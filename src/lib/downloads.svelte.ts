/**
 * Offline downloads (Android app only): whole albums or playlists saved to the phone.
 *
 * Each song's MP3 is stored once in the app's private storage (music/<trackId>.mp3), however many
 * downloaded albums/playlists include it, and deleted only when none of them need it any more.
 * The player plays the local file whenever there is one (see player.#link).
 *
 * Cover art is saved too (art/…), so covers show offline. Cover links from the API are signed and
 * change each time, so a cover is known by its path in the library bucket, which doesn't. Library
 * and playlists swap in the saved copy (see localArt / onArtChanged).
 *
 * What's downloaded is remembered on the phone (localStorage), next to the files themselves.
 */
import { api } from './api';
import { isNative } from './native';
import type { Track } from './types';

const STORE_KEY = 'noraebang:downloads';

export type CollectionKind = 'album' | 'playlist';
export type DownloadEntry = {
	key: string; // "album:<id>" / "playlist:<id>"
	kind: CollectionKind;
	id: string;
	title: string;
	subtitle: string;
	trackIds: string[]; // the songs as they were when last downloaded
	artKeys?: string[]; // its covers (songs' album art, a playlist's own cover)
	downloadedAt: string;
};
type FileInfo = { uri: string; size: number };
type Saved = {
	entries: Record<string, DownloadEntry>;
	files: Record<string, FileInfo>;
	arts?: Record<string, FileInfo>;
};

/** A cover's lasting identity: its path in the bucket (the signed link's query changes). */
function artKey(url: string | undefined): string | null {
	if (!url || url.includes('/_capacitor_file_') || url.startsWith('blob:')) return null;
	try {
		return new URL(url).pathname;
	} catch {
		return null;
	}
}

const convert = (uri: string) => {
	const cap = (window as { Capacitor?: { convertFileSrc?: (path: string) => string } }).Capacitor;
	return cap?.convertFileSrc ? cap.convertFileSrc(uri) : null;
};

export type DownloadState = 'none' | 'partial' | 'downloading' | 'done';

export const collectionKey = (kind: CollectionKind, id: string) => `${kind}:${id}`;

function load(): Saved {
	try {
		const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
		if (saved?.entries && saved?.files) return saved;
	} catch {
		/* not in a browser, or nothing saved yet */
	}
	return { entries: {}, files: {} };
}

type Job = {
	key: string;
	trackIds: string[];
	arts: string[]; // cover links to save (after the songs)
	done: number;
	failed: number;
	cancelled: boolean;
};

class Downloads {
	/** Downloads exist only inside the Android app. */
	readonly available = isNative();
	entries = $state<Record<string, DownloadEntry>>({});
	files = $state<Record<string, FileInfo>>({});
	arts = $state<Record<string, FileInfo>>({});
	/** Called when saved covers come (removed = false) or go (true), so lists can swap them in
	 * or back out. */
	artListeners = new Set<(removed: boolean) => void>();
	/** The download in progress (one at a time; more wait in line). */
	job = $state<Job | null>(null);
	// Reactive (like job) so buttons update; jobs are always used through these proxies.
	#waiting = $state<Job[]>([]);
	error = $state<string | null>(null);

	constructor() {
		if (!this.available) return;
		const saved = load();
		this.entries = saved.entries;
		this.files = saved.files;
		this.arts = saved.arts ?? {};
	}

	/** Every downloaded album/playlist, newest first. */
	get list(): DownloadEntry[] {
		return Object.values(this.entries).sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt));
	}

	/** Bytes used by downloaded songs. */
	get totalBytes(): number {
		const sum = (files: Record<string, FileInfo>) => Object.values(files).reduce((n, f) => n + f.size, 0);
		return sum(this.files) + sum(this.arts);
	}

	/** Bytes used by one album/playlist's songs (songs shared with others count in each). */
	bytesOf(key: string): number {
		return (this.entries[key]?.trackIds ?? []).reduce((sum, id) => sum + (this.files[id]?.size ?? 0), 0);
	}

	get active(): boolean {
		return this.job !== null;
	}

	/** For the download button: has this album/playlist (with its songs right now) been saved? */
	state(key: string, tracks: Track[]): DownloadState {
		if (this.job?.key === key || this.#waiting.some((j) => j.key === key)) return 'downloading';
		if (!this.entries[key]) return 'none';
		return tracks.every((t) => this.files[t.id]) ? 'done' : 'partial';
	}

	progress(key: string): { done: number; total: number } | null {
		if (this.job?.key !== key) return null;
		return { done: this.job.done, total: this.job.trackIds.length };
	}

	/** A local address the player can use for this song, if it's downloaded. */
	localUrl(trackId: string): string | null {
		const file = this.files[trackId];
		return file ? convert(file.uri) : null;
	}

	/** The saved copy of a cover, if it's been downloaded (else null: use the link as is). */
	localArt(url: string | undefined): string | null {
		const key = artKey(url);
		const file = key ? this.arts[key] : undefined;
		return file ? convert(file.uri) : null;
	}

	/** True for a cover address that points at a saved copy. */
	isLocal(url: string | undefined): boolean {
		return !!url?.includes('/_capacitor_file_');
	}

	/** Download an album or playlist (or just its missing songs, if it's already downloaded),
	 * with its cover art. `cover` is a playlist's own cover, if it has one. */
	download(kind: CollectionKind, id: string, title: string, subtitle: string, tracks: Track[], cover?: string) {
		if (!this.available) return;
		const key = collectionKey(kind, id);
		const artUrls = new Map<string, string>(); // key -> link to fetch it from
		for (const url of [cover, ...tracks.map((t) => t.artUrl)]) {
			const k = artKey(url);
			if (k && url && !artUrls.has(k)) artUrls.set(k, url);
		}
		const keptArt = this.entries[key]?.artKeys ?? [];
		this.entries = {
			...this.entries,
			[key]: {
				key,
				kind,
				id,
				title,
				subtitle,
				trackIds: tracks.map((t) => t.id),
				artKeys: [...new Set([...artUrls.keys(), ...keptArt])],
				downloadedAt: this.entries[key]?.downloadedAt ?? new Date().toISOString()
			}
		};
		this.#save();
		const missing = tracks.map((t) => t.id).filter((tid) => !this.files[tid]);
		const missingArt = [...artUrls].filter(([k]) => !this.arts[k]).map(([, url]) => url);
		if (!missing.length && !missingArt.length) return;
		this.#waiting.push({ key, trackIds: missing, arts: missingArt, done: 0, failed: 0, cancelled: false });
		if (!this.job) void this.#run();
	}

	/** Stop downloading this album/playlist (what's already saved stays). */
	cancel(key: string) {
		this.#waiting = this.#waiting.filter((j) => j.key !== key);
		if (this.job?.key === key) this.job.cancelled = true;
	}

	/** Remove a downloaded album/playlist, deleting songs nothing else downloaded needs. */
	async remove(key: string) {
		this.cancel(key);
		const entry = this.entries[key];
		if (!entry) return;
		const { [key]: _gone, ...rest } = this.entries;
		this.entries = rest;
		const stillNeeded = new Set(Object.values(rest).flatMap((e) => e.trackIds));
		await this.#deleteFiles(entry.trackIds.filter((id) => !stillNeeded.has(id)));
		const artNeeded = new Set(Object.values(rest).flatMap((e) => e.artKeys ?? []));
		await this.#deleteArt((entry.artKeys ?? []).filter((k) => !artNeeded.has(k)));
		this.#save();
	}

	async removeAll() {
		this.#waiting = [];
		if (this.job) this.job.cancelled = true;
		this.entries = {};
		await this.#deleteFiles(Object.keys(this.files));
		await this.#deleteArt(Object.keys(this.arts));
		this.#save();
	}

	async #deleteArt(keys: string[]) {
		if (!keys.length) return;
		const { Filesystem } = await import('@capacitor/filesystem');
		const arts = { ...this.arts };
		for (const k of keys) {
			const file = arts[k];
			if (!file) continue;
			try {
				await Filesystem.deleteFile({ path: file.uri });
			} catch {
				/* already gone */
			}
			delete arts[k];
		}
		this.arts = arts;
		this.artListeners.forEach((fn) => fn(true));
	}

	async #deleteFiles(ids: string[]) {
		if (!ids.length) return;
		const { Filesystem } = await import('@capacitor/filesystem');
		const files = { ...this.files };
		for (const id of ids) {
			const file = files[id];
			if (!file) continue;
			try {
				await Filesystem.deleteFile({ path: file.uri });
			} catch {
				/* already gone */
			}
			delete files[id];
		}
		this.files = files;
	}

	async #run() {
		const { Filesystem, Directory } = await import('@capacitor/filesystem');
		const { FileTransfer } = await import('@capacitor/file-transfer');
		this.error = null;
		for (const folder of ['music', 'art']) {
			try {
				await Filesystem.mkdir({ path: folder, directory: Directory.Data, recursive: true });
			} catch {
				/* already there */
			}
		}
		while (this.#waiting.length) {
			this.job = this.#waiting.shift()!;
			const job = this.job; // the reactive one: progress shows as it goes
			for (const trackId of job.trackIds) {
				if (job.cancelled) break;
				try {
					if (!this.files[trackId]) {
						const { url } = await api<{ url: string }>(`/tracks/${trackId}/stream`);
						const { uri } = await Filesystem.getUri({ directory: Directory.Data, path: `music/${trackId}.mp3` });
						await FileTransfer.downloadFile({ url, path: uri });
						const { size } = await Filesystem.stat({ path: uri });
						this.files = { ...this.files, [trackId]: { uri, size } };
						this.#save();
					}
				} catch (err) {
					job.failed++;
					this.error = err instanceof Error ? err.message : 'A song could not be downloaded.';
				}
				job.done++;
			}
			// Then its covers (quietly: a missing cover isn't worth an error).
			let savedArt = false;
			for (const url of job.arts) {
				if (job.cancelled) break;
				const k = artKey(url);
				if (!k || this.arts[k]) continue;
				try {
					const ext = k.split('.').pop()?.toLowerCase() ?? 'jpg';
					const name = `${k.replace(/[^a-z0-9]+/gi, '_').slice(-80)}.${ext}`;
					const { uri } = await Filesystem.getUri({ directory: Directory.Data, path: `art/${name}` });
					await FileTransfer.downloadFile({ url, path: uri });
					const { size } = await Filesystem.stat({ path: uri });
					this.arts = { ...this.arts, [k]: { uri, size } };
					this.#save();
					savedArt = true;
				} catch {
					/* the song plays without its cover */
				}
			}
			if (savedArt) this.artListeners.forEach((fn) => fn(false));
			// Cancelled before anything was saved: forget it entirely.
			if (job.cancelled && this.entries[job.key] && !this.entries[job.key].trackIds.some((id) => this.files[id])) {
				const { [job.key]: _gone, ...rest } = this.entries;
				this.entries = rest;
				this.#save();
			}
		}
		this.job = null;
	}

	#save() {
		try {
			localStorage.setItem(
				STORE_KEY,
				JSON.stringify({ entries: this.entries, files: this.files, arts: this.arts })
			);
		} catch {
			/* storage full or blocked: the files are still there */
		}
	}
}

export const downloads = new Downloads();

/** "1.2 GB", "340 MB" */
export function formatBytes(bytes: number): string {
	if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
	if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`;
	if (bytes > 0) return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
	return '0 MB';
}
