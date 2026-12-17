import { api } from './api';
import { downloads } from './downloads.svelte';
import { keepLinks } from './covers';
import { resizeCover } from './image';
import { SyncedList } from './synced-list.svelte';
import type { Playlist } from './types';

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

type Editable = Partial<Pick<Playlist, 'name' | 'description' | 'pinned' | 'trackIds'>> & {
	coverKey?: string | null;
};

/** A playlist cover downloaded to the phone (Android app) replaces its online link. */
function localize(p: Playlist): Playlist {
	const local = downloads.localArt(p.coverUrl);
	return local ? { ...p, coverUrl: local } : p;
}

/** The list as the API sends it: the playlists, and your own order of them. */
type Listing = { playlists: Playlist[]; order: string[] };

class Playlists {
	items = $state<Playlist[]>([]);
	/** Your own order (playlist IDs), dragged into place on the Playlists page. */
	order = $state<string[]>([]);
	#list = new SyncedList<Listing>({
		key: 'playlists',
		fetch: async () => {
			const { playlists, order } = await api<Partial<Listing>>('/playlists');
			return { playlists: playlists ?? [], order: order ?? [] };
		},
		show: ({ playlists, order }) => {
			this.items = playlists.map(localize);
			this.order = order;
		},
		empty: { playlists: [], order: [] },
		merge: (fresh, previous) => {
			const link = keepLinks(previous.playlists.map((p) => p.coverUrl));
			const playlists = fresh.playlists.map((p) => (p.coverUrl ? { ...p, coverUrl: link(p.coverUrl) } : p));
			return { ...fresh, playlists };
		},
		failed: 'Could not load playlists.'
	});

	constructor() {
		downloads.artListeners.add((removed) => {
			this.#list.redraw();
			if (removed) void this.load(true);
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
		return this.#list.loaded;
	}
	get loading() {
		return this.#list.loading;
	}
	get error() {
		return this.#list.error;
	}

	get(id: string): Playlist | undefined {
		return this.items.find((p) => p.id === id);
	}

	load(force = false): Promise<void> {
		return this.#list.load(force);
	}

	/** Use `ids` as the new order (shown straight away), then save it. */
	setOrder(ids: string[]) {
		return this.#list.change(async () => {
			const before = this.order;
			this.order = ids;
			try {
				await api('/playlists/order', {
					method: 'PUT',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ ids })
				});
				this.#list.confirm((l) => ({ ...l, order: ids }));
			} catch (err) {
				this.order = before;
				throw err;
			}
		});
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
		const added = (list: Playlist[]) => [...list.filter((p) => p.id !== created.id), created];
		this.items = added(this.items);
		this.#list.confirm((l) => ({ ...l, playlists: added(l.playlists) }));
		return created;
	}

	async update(id: string, patch: Editable): Promise<Playlist> {
		const updated = await api<Playlist>(`/playlists/${id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(patch)
		});
		this.#replace(updated);
		this.#list.confirm((l) => ({
			...l,
			playlists: l.playlists.map((p) => (p.id === id ? updated : p))
		}));
		return updated;
	}

	/** Update the screen immediately, then save; put things back if saving fails. */
	#optimistic(id: string, patch: Partial<Playlist> & Editable) {
		return this.#list.change(async () => {
			const before = this.get(id);
			if (!before) return;
			this.#replace({ ...before, ...(patch as Partial<Playlist>) });
			try {
				await this.update(id, patch);
			} catch (err) {
				this.#replace(before);
				throw err;
			}
		});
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
		const without = (list: Playlist[]) => list.filter((p) => p.id !== id);
		this.items = without(this.items);
		this.#list.confirm((l) => ({ ...l, playlists: without(l.playlists) }));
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
