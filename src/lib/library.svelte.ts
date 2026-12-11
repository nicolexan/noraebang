import { api } from './api';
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

class Library {
	tracks = $state<Track[]>([]);
	loading = $state(false);
	error = $state<string | null>(null);
	/** Song edits that are still saving: layered over whatever the server sends back. */
	overlay: ((t: Track) => Track) | null = null;
	#loadedAt = 0;
	#inflight: Promise<void> | null = null;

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
			this.tracks = sortTracks(this.overlay ? tracks.map(this.overlay) : tracks);
			this.#loadedAt = Date.now();
		} catch (err) {
			this.error = err instanceof Error ? err.message : 'Could not load your library.';
		} finally {
			this.loading = false;
		}
	}

	/** Swap in new versions of some songs (after editing their details). */
	replace(updated: Track[]) {
		const byId = new Map(updated.map((t) => [t.id, t]));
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
