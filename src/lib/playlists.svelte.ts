import { api } from './api';
import { downloads } from './downloads.svelte';
import { readOffline, saveOffline } from './offline';
import { resizeCover } from './image';
import type { Playlist } from './types';

const STALE_AFTER_MS = 45 * 60 * 1000; // cover links expire after a few hours
const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

type Editable = Partial<Pick<Playlist, 'name' | 'description' | 'pinned' | 'trackIds'>> & {
	coverKey?: string | null;
};

/** A playlist cover downloaded to the phone (Android app) replaces its online link. */
function localize(p: Playlist): Playlist {
	const local = downloads.localArt(p.coverUrl);
	return local ? { ...p, coverUrl: local } : p;
}

class Playlists {
	items = $state<Playlist[]>([]);
	/** Your own order (playlist IDs), dragged into place on the Playlists page. */
	order = $state<string[]>([]);
	loading = $state(false);
	error = $state<string | null>(null);
	#loadedAt = $state(0); // reactive: pages opened directly wait on `loaded`
	#inflight: Promise<void> | null = null;

	constructor() {
		downloads.artListeners.add((removed) => {
			if (!removed) {
				this.items = this.items.map(localize);
				return;
			}
			// A saved cover was deleted: back to the phone's copy of the list, then fresh links.
			const saved = readOffline<{ playlists: Playlist[] }>('playlists');
			if (saved) this.items = saved.playlists.map(localize);
			void this.load(true);
		});
	}

	/** In your order. Playlists you haven't placed yet (e.g. new ones) come first, newest first. */
	all = $derived.by(() => {
		const rank = new Map(this.order.map((id, i) => [id, i]));
		const unplaced = this.items
			.filter((p) => !rank.has(p.id))
			.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || collator.compare(a.name, b.name));
		const placed = this.items
			.filter((p) => rank.has(p.id))
			.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
		return [...unplaced, ...placed];
	});
	/** Pinned, in the order they were pinned. */
	pinned = $derived(
		this.items
			.filter((p) => p.pinned)
			.sort((a, b) => (a.pinnedAt ?? '').localeCompare(b.pinnedAt ?? ''))
	);

	get loaded() {
		return this.#loadedAt > 0;
	}

	get(id: string): Playlist | undefined {
		return this.items.find((p) => p.id === id);
	}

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
			const { playlists, order } = await api<{ playlists: Playlist[]; order?: string[] }>(
				'/playlists'
			);
			this.items = playlists.map(localize);
			this.order = order ?? [];
			this.#loadedAt = Date.now();
			saveOffline('playlists', { playlists, order: this.order });
		} catch (err) {
			this.error = err instanceof Error ? err.message : 'Could not load playlists.';
			// No connection (Android app): show the copy saved on the phone instead.
			const saved = this.loaded ? null : readOffline<{ playlists: Playlist[]; order: string[] }>('playlists');
			if (saved) {
				this.items = saved.playlists.map(localize);
				this.order = saved.order;
				this.#loadedAt = Date.now() - STALE_AFTER_MS + 60_000; // offline copy: try the server again in a minute
			}
		} finally {
			this.loading = false;
		}
	}

	/** Use `ids` as the new order (shown straight away), then save it. */
	async setOrder(ids: string[]) {
		const before = this.order;
		this.order = ids;
		try {
			await api('/playlists/order', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ ids })
			});
		} catch (err) {
			this.order = before;
			throw err;
		}
	}

	#replace(updated: Playlist) {
		this.items = this.items.map((p) => (p.id === updated.id ? localize(updated) : p));
	}

	async create(name: string, description = '', trackIds: string[] = []): Promise<Playlist> {
		const created = await api<Playlist>('/playlists', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ name, description, trackIds })
		});
		this.items = [...this.items, created];
		return created;
	}

	async update(id: string, patch: Editable): Promise<Playlist> {
		const updated = await api<Playlist>(`/playlists/${id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(patch)
		});
		this.#replace(updated);
		return updated;
	}

	/** Update the screen immediately, then save; put things back if saving fails. */
	async #optimistic(id: string, patch: Partial<Playlist> & Editable) {
		const before = this.get(id);
		if (!before) return;
		this.#replace({ ...before, ...(patch as Partial<Playlist>) });
		try {
			await this.update(id, patch);
		} catch (err) {
			this.#replace(before);
			throw err;
		}
	}

	togglePin(id: string) {
		const p = this.get(id);
		if (!p) return Promise.resolve();
		return this.#optimistic(id, {
			pinned: !p.pinned,
			pinnedAt: p.pinned ? undefined : new Date().toISOString()
		});
	}

	/** Add songs that aren't already in the playlist. Returns how many were new. */
	async addTracks(id: string, trackIds: string[]): Promise<number> {
		const p = this.get(id);
		if (!p) return 0;
		const fresh = trackIds.filter((t) => !p.trackIds.includes(t));
		if (fresh.length) await this.#optimistic(id, { trackIds: [...p.trackIds, ...fresh] });
		return fresh.length;
	}

	removeTrack(id: string, trackId: string) {
		return this.removeTracks(id, [trackId]);
	}

	removeTracks(id: string, trackIds: string[]) {
		const p = this.get(id);
		if (!p) return Promise.resolve();
		const gone = new Set(trackIds);
		return this.#optimistic(id, { trackIds: p.trackIds.filter((t) => !gone.has(t)) });
	}

	/** Save a new song order (from drag-to-reorder). */
	reorder(id: string, trackIds: string[]) {
		return this.#optimistic(id, { trackIds });
	}

	async remove(id: string) {
		await api(`/playlists/${id}`, { method: 'DELETE' });
		this.items = this.items.filter((p) => p.id !== id);
	}

	/** Resize, upload straight to S3 through a presigned link, then attach it. */
	async setCover(id: string, file: Blob) {
		const image = await resizeCover(file);
		const { uploadUrl, key, headers } = await api<{
			uploadUrl: string;
			key: string;
			headers: Record<string, string>;
		}>(`/playlists/${id}/cover`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ contentType: 'image/jpeg' })
		});
		const res = await fetch(uploadUrl, { method: 'PUT', headers, body: image });
		if (!res.ok) throw new Error(`Cover upload failed (${res.status}).`);
		await this.update(id, { coverKey: key });
	}

	removeCover(id: string) {
		return this.update(id, { coverKey: null });
	}
}

export const playlists = new Playlists();
