import { api } from './api';
import { downloads } from './downloads.svelte';
import { readOffline, saveOffline } from './offline';
import type { Track } from './types';

// Cover-art links from the API expire after a few hours; reload the list well before that.
const STALE_AFTER_MS = 45 * 60 * 1000;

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

class Library {
	tracks = $state<Track[]>([]);
	loading = $state(false);
	error = $state<string | null>(null);
	/** Song edits that are still saving: layered over whatever the server sends back. */
	overlay: ((t: Track) => Track) | null = null;
	#loadedAt = $state(0); // reactive: pages opened directly wait on `loaded`
	#inflight: Promise<void> | null = null;

	constructor() {
		downloads.artListeners.add((removed) => {
			if (!removed) {
				this.tracks = this.tracks.map(localize);
				return;
			}
			// A saved cover was deleted: rebuild from the copy on the phone (right away, works
			// offline), then fetch fresh links from the server.
			const saved = readOffline<Track[]>('tracks');
			if (saved) this.#show(saved);
			void this.load(true);
		});
	}

	#show(tracks: Track[]) {
		const shown = tracks.map(localize);
		this.tracks = sortTracks(this.overlay ? shown.map(this.overlay) : shown);
	}

	get loaded() {
		return this.#loadedAt > 0;
	}

	/** Load the track list (no-op if it's fresh, unless forced). */
	load(force = false): Promise<void> {
		if (this.#inflight) return this.#inflight;
		if (!force && this.loaded && Date.now() - this.#loadedAt < STALE_AFTER_MS) {
			return Promise.resolve();
		}
		this.#inflight = this.#fetch().finally(() => (this.#inflight = null));
		return this.#inflight;
	}

	async #fetch() {
		this.loading = true;
		this.error = null;
		try {
			const { tracks } = await api<{ tracks: Track[] }>('/tracks');
			this.#show(tracks);
			this.#loadedAt = Date.now();
			saveOffline('tracks', tracks);
		} catch (err) {
			this.error = err instanceof Error ? err.message : 'Could not load your library.';
			// No connection (Android app): show the copy saved on the phone instead.
			const saved = this.loaded ? null : readOffline<Track[]>('tracks');
			if (saved) {
				this.#show(saved);
				this.#loadedAt = Date.now() - STALE_AFTER_MS + 60_000; // offline copy: try the server again in a minute
			}
		} finally {
			this.loading = false;
		}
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
		void this.load(true);
	}
}

export const library = new Library();
