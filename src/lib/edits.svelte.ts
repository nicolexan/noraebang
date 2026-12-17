/**
 * Saving edited song details in the background.
 *
 * Edits show up everywhere straight away; meanwhile each song's MP3 has its ID3 tags
 * rewritten in S3 by the API (PATCH /tracks/{id}, a second or so per song), a few at a time.
 * The little status pill counts through them, and you can keep using the app. If a song
 * can't be saved, it goes back to how it was and the pill offers a retry.
 *
 * A new album cover is uploaded once (POST /albums/art), shown straight away, and written
 * into each song's MP3 along with any other changes.
 */
import { api } from './api';
import { library } from './library.svelte';
import { player } from './player.svelte';
import type { Track } from './types';

export type TrackChanges = {
	title?: string;
	artist?: string | null;
	albumArtist?: string | null;
	album?: string | null;
	genre?: string | null;
	year?: number | null;
	trackNo?: number | null;
	discNo?: number | null;
};

const CONCURRENCY = 3;
const DONE_MS = 2500; // how long "Saved" stays up

// What the server fills in when these are left blank (see the ingest Lambda).
const BLANK: Partial<Record<keyof TrackChanges, string>> = {
	artist: 'Unknown Artist',
	album: 'Unknown Album',
	genre: 'Unknown'
};

/** The track as it will look once `changes` are saved. */
export function applyChanges(track: Track, changes: TrackChanges): Track {
	const out: Record<string, unknown> = { ...track };
	for (const [field, value] of Object.entries(changes) as [keyof TrackChanges, unknown][]) {
		if (value === null || value === '') {
			if (BLANK[field]) out[field] = BLANK[field];
			else delete out[field];
		} else {
			out[field] = value;
		}
	}
	return out as Track;
}

/** A new cover: uploaded once (lazily, and again if that failed), shared by an album's songs. */
type Cover = { blob: Blob; preview: string; key?: Promise<string> };

function coverKey(cover: Cover): Promise<string> {
	cover.key ??= uploadCover(cover.blob).catch((err) => {
		cover.key = undefined; // a retry uploads it again
		throw err;
	});
	return cover.key;
}

async function uploadCover(blob: Blob): Promise<string> {
	const { uploadUrl, key, headers } = await api<{
		uploadUrl: string;
		key: string;
		headers: Record<string, string>;
	}>('/albums/art', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ contentType: blob.type || 'image/jpeg' })
	});
	const res = await fetch(uploadUrl, { method: 'PUT', headers, body: blob });
	if (!res.ok) throw new Error(`Cover upload failed (${res.status}).`);
	return key;
}

type Job = { id: string; changes: TrackChanges; cover?: Cover };

class Edits {
	/** Songs in this batch (cleared once everything is saved and the pill has gone). */
	total = $state(0);
	saved = $state(0);
	failed = $state<Job[]>([]);
	error = $state<string | null>(null);

	#waiting: Job[] = [];
	#running = 0;
	/** Unsaved changes per song (merged), layered over the server's copy. */
	#pending = new Map<string, TrackChanges>();
	/** Unsaved new covers per song (a local preview URL). */
	#pendingArt = new Map<string, string>();
	/** Jobs per song that haven't finished yet. */
	#open = new Map<string, number>();
	/** Each edited song as the server last confirmed it: what to go back to on failure. */
	#confirmed = new Map<string, Track>();
	#doneTimer: ReturnType<typeof setTimeout> | undefined;

	get busy() {
		return this.saved + this.failed.length < this.total;
	}

	constructor() {
		library.overlay = (t) => this.#display(t);
		if (typeof window !== 'undefined') {
			// Closing the tab mid-save would leave the rest unsaved.
			window.addEventListener('beforeunload', (e) => {
				if (this.busy) e.preventDefault();
			});
		}
	}

	/** Save changes (and optionally a new cover, as a JPEG/PNG/WebP blob) to one or more songs.
	 * Songs with nothing to change are skipped. */
	save(edits: { track: Track; changes: TrackChanges }[], coverImage?: Blob) {
		const cover = coverImage && { blob: coverImage, preview: URL.createObjectURL(coverImage) };
		const shown: Track[] = [];
		for (const { track, changes } of edits) {
			if (!Object.keys(changes).length && !cover) continue;
			shown.push(this.#enqueue(track, changes, cover));
		}
		if (!shown.length) return;
		this.#show(shown);
		this.#pump();
	}

	/** Try the songs that failed again. */
	retry() {
		const jobs = this.failed;
		this.failed = [];
		this.error = null;
		this.total -= jobs.length;
		const shown: Track[] = [];
		for (const job of jobs) {
			const track = library.tracks.find((t) => t.id === job.id);
			if (track) shown.push(this.#enqueue(track, job.changes, job.cover));
		}
		this.#show(shown);
		this.#pump();
	}

	/** Hide the pill after a failure (the failed songs stay as they were). */
	dismiss() {
		this.failed = [];
		this.error = null;
		if (!this.busy) this.#reset();
	}

	#enqueue(track: Track, changes: TrackChanges, cover?: Cover): Track {
		clearTimeout(this.#doneTimer);
		if (!this.busy && !this.failed.length) this.#reset(); // a fresh batch
		const { id } = track;
		if (!this.#confirmed.has(id)) this.#confirmed.set(id, track);
		this.#pending.set(id, { ...this.#pending.get(id), ...changes });
		if (cover) this.#pendingArt.set(id, cover.preview);

		// Not started yet? Fold the new changes into it instead of saving the file twice.
		const waiting = this.#waiting.find((j) => j.id === id);
		if (waiting) {
			waiting.changes = { ...waiting.changes, ...changes };
			if (cover) waiting.cover = cover;
		} else {
			this.#waiting.push({ id, changes, cover });
			this.#open.set(id, (this.#open.get(id) ?? 0) + 1);
			this.total++;
		}
		return this.#display(track);
	}

	/** A song as it will look once its pending edits are saved. */
	#display(track: Track): Track {
		const changes = this.#pending.get(track.id);
		const art = this.#pendingArt.get(track.id);
		const shown = changes ? applyChanges(track, changes) : track;
		return art ? { ...shown, artUrl: art } : shown;
	}

	#pump() {
		while (this.#running < CONCURRENCY && this.#waiting.length) {
			const job = this.#waiting.shift()!;
			this.#running++;
			void this.#run(job).finally(() => {
				this.#running--;
				this.#pump();
				if (!this.busy && !this.failed.length) {
					this.#doneTimer = setTimeout(() => this.#reset(), DONE_MS);
				}
			});
		}
	}

	async #run(job: Job) {
		let result: Track | null = null;
		try {
			const body: Record<string, unknown> = { ...job.changes };
			if (job.cover) body.art = await coverKey(job.cover);
			({ track: result } = await api<{ track: Track }>(`/tracks/${job.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(body)
			}));
			this.saved++;
		} catch (err) {
			this.failed = [...this.failed, job];
			this.error = err instanceof Error ? err.message : 'Could not save.';
		}
		this.#settle(job.id, result);
	}

	/** A save finished: show the server's copy (plus any edits still to come for this song). */
	#settle(id: string, saved: Track | null) {
		if (saved) {
			this.#confirmed.set(id, saved);
			library.confirm(saved);
		}
		const open = (this.#open.get(id) ?? 1) - 1;
		const base = this.#confirmed.get(id);
		if (open > 0) {
			this.#open.set(id, open);
		} else {
			this.#open.delete(id);
			this.#pending.delete(id);
			this.#pendingArt.delete(id);
			this.#confirmed.delete(id);
		}
		if (base) this.#show([this.#display(base)]);
	}

	#show(tracks: Track[]) {
		library.replace(tracks);
		player.updateTracks(tracks);
	}

	#reset() {
		this.total = 0;
		this.saved = 0;
	}
}

export const edits = new Edits();
