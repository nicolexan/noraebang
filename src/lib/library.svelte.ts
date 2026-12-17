import { api } from './api';
import { downloads } from './downloads.svelte';
import { keepLinks } from './covers';
import { SyncedList } from './synced-list.svelte';
import type { Track } from './types';

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

/** Default library order: album artist, album, disc, track number, title. */
export function sortTracks(tracks: Track[]): Track[] {
	return [...tracks].sort(
		(a, b) =>
			collator.compare(a.albumArtist || a.artist, b.albumArtist || b.artist) ||
			collator.compare(a.album, b.album) ||
			(a.discNo ?? 1) - (b.discNo ?? 1) ||
			(a.trackNo ?? 0) - (b.trackNo ?? 0) ||
			collator.compare(a.title, b.title)
	);
}

/** A cover downloaded to the phone (Android app) replaces its online link. */
function localize(t: Track): Track {
	const local = downloads.localArt(t.artUrl);
	return local ? { ...t, artUrl: local } : t;
}

/** The list for saving: an album's songs share one long cover link, so each is stored once. */
type Packed = { covers: string[]; tracks: (Omit<Track, 'artUrl'> & { art?: number })[] };

function pack(tracks: Track[]): Packed {
	const covers = new Map<string, number>();
	const packed = tracks.map(({ artUrl, ...t }) => {
		if (!artUrl) return t;
		if (!covers.has(artUrl)) covers.set(artUrl, covers.size);
		return { ...t, art: covers.get(artUrl) };
	});
	return { covers: [...covers.keys()], tracks: packed };
}

function unpack(saved: unknown): Track[] {
	const { covers, tracks } = saved as Packed;
	return tracks.map(({ art, ...t }) => (art === undefined ? t : { ...t, artUrl: covers[art] }));
}

class Library {
	tracks = $state<Track[]>([]);
	/** Song edits that are still saving: layered over whatever the server sends back. */
	overlay: ((t: Track) => Track) | null = null;
	/** Called with the list after each refresh, so songs already queued get its cover links. */
	onRefresh: ((tracks: Track[]) => void) | null = null;
	#wantNewLinks = false;
	#list = new SyncedList<Track[]>({
		key: 'tracks',
		fetch: async () => (await api<{ tracks: Track[] }>('/tracks')).tracks,
		show: (tracks) => this.#show(tracks),
		empty: [],
		merge: (fresh, previous) => {
			if (this.#wantNewLinks) {
				this.#wantNewLinks = false;
				return fresh;
			}
			const link = keepLinks(previous.map((t) => t.artUrl));
			return fresh.map((t) => (t.artUrl ? { ...t, artUrl: link(t.artUrl) } : t));
		},
		pack,
		unpack,
		failed: 'Could not load your library.'
	});

	constructor() {
		downloads.artListeners.add((removed) => {
			this.#list.redraw(); // right away, works offline
			if (removed) void this.load(true); // back to online covers: make sure the links work
		});
	}

	#show(tracks: Track[]) {
		const shown = tracks.map(localize);
		this.tracks = sortTracks(this.overlay ? shown.map(this.overlay) : shown);
		this.onRefresh?.(this.tracks);
	}

	get loaded() {
		return this.#list.loaded;
	}
	get loading() {
		return this.#list.loading;
	}
	get error() {
		return this.#list.error;
	}

	/** Load the track list (no-op if it's fresh, unless forced). */
	load(force = false): Promise<void> {
		return this.#list.load(force);
	}

	/** The server saved an edited song: remember its version for next time. */
	confirm(saved: Track) {
		this.#list.confirm((tracks) => tracks.map((t) => (t.id === saved.id ? saved : t)));
	}

	/** Swap in new versions of some songs (after editing their details). */
	replace(updated: Track[]) {
		const byId = new Map(updated.map((t) => [t.id, localize(t)]));
		this.tracks = sortTracks(this.tracks.map((t) => byId.get(t.id) ?? t));
	}

	/** A cover failed to load: its link has probably expired, so refresh (at most once a minute). */
	#lastArtRetry = 0;
	artFailed() {
		if (Date.now() - this.#lastArtRetry < 60_000) return;
		this.#lastArtRetry = Date.now();
		this.#wantNewLinks = true;
		void this.load(true);
	}
}

export const library = new Library();
