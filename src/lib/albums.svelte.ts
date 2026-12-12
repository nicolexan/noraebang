/**
 * Albums are derived from the library's track tags (album artist + album title), so there's
 * nothing extra to store, except which albums you've pinned, which is saved via the API.
 */
import { api } from './api';
import { readOffline, saveOffline } from './offline';
import { library } from './library.svelte';
import type { Track } from './types';

const UNKNOWN_ALBUM = 'Unknown Album';
const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

export type Album = {
	id: string;
	title: string;
	artist: string;
	year?: number;
	artUrl?: string;
	addedAt: string; // most recent song added
	tracks: Track[]; // disc/track order
	durationSec: number;
};

/** 64-bit FNV-1a as 16 hex chars: a stable, URL-friendly album ID. */
function hash64(text: string): string {
	let h = 0xcbf29ce484222325n;
	for (const byte of new TextEncoder().encode(text)) {
		h ^= BigInt(byte);
		h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
	}
	return h.toString(16).padStart(16, '0');
}

export const albumArtist = (t: Track) => t.albumArtist || t.artist;

/** The album a track belongs to, or null for songs without an album tag. */
export function albumIdOf(t: Track): string | null {
	if (!t.album || t.album === UNKNOWN_ALBUM) return null;
	return hash64(`${albumArtist(t).toLowerCase()}|${t.album.toLowerCase()}`);
}

function groupAlbums(tracks: Track[]): Album[] {
	const byId = new Map<string, Album>();
	for (const t of tracks) {
		const id = albumIdOf(t);
		if (!id) continue;
		let album = byId.get(id);
		if (!album) {
			album = {
				id,
				title: t.album,
				artist: albumArtist(t),
				tracks: [],
				durationSec: 0,
				addedAt: ''
			};
			byId.set(id, album);
		}
		album.tracks.push(t);
		album.durationSec += t.durationSec ?? 0;
		album.year ??= t.year;
		album.artUrl ??= t.artUrl;
		if ((t.addedAt ?? '') > album.addedAt) album.addedAt = t.addedAt ?? '';
	}
	for (const album of byId.values()) {
		album.tracks.sort(
			(a, b) =>
				(a.discNo ?? 1) - (b.discNo ?? 1) ||
				(a.trackNo ?? 0) - (b.trackNo ?? 0) ||
				collator.compare(a.title, b.title)
		);
	}
	return [...byId.values()].sort(
		(a, b) => collator.compare(a.artist, b.artist) || collator.compare(a.title, b.title)
	);
}

type Pin = { id: string; pinnedAt: string };

class Albums {
	/** All albums, by artist then title. */
	all = $derived(groupAlbums(library.tracks));
	pins = $state<Pin[]>([]);
	#loaded = false;

	get(id: string): Album | undefined {
		return this.all.find((a) => a.id === id);
	}

	isPinned(id: string) {
		return this.pins.some((p) => p.id === id);
	}

	/** Pinned albums that still exist in the library, with when they were pinned. */
	pinned = $derived(
		this.pins
			.map((p) => ({ album: this.all.find((a) => a.id === p.id), pinnedAt: p.pinnedAt }))
			.filter((x): x is { album: Album; pinnedAt: string } => !!x.album)
	);

	async load(force = false) {
		if (this.#loaded && !force) return;
		try {
			const { albums } = await api<{ albums: Pin[] }>('/albums/pins');
			this.pins = albums;
			this.#loaded = true;
			saveOffline('albumPins', albums);
		} catch {
			// Pins are a nicety; offline (Android app) use the copy saved on the phone.
			if (!this.#loaded) this.pins = readOffline<Pin[]>('albumPins') ?? this.pins;
		}
	}

	/** Pin/unpin immediately on screen, then save; undo if saving fails. */
	async togglePin(id: string) {
		const before = this.pins;
		const pinning = !this.isPinned(id);
		this.pins = pinning
			? [...before, { id, pinnedAt: new Date().toISOString() }]
			: before.filter((p) => p.id !== id);
		try {
			await api(`/albums/${id}/pin`, { method: pinning ? 'PUT' : 'DELETE' });
		} catch (err) {
			this.pins = before;
			throw err;
		}
		return pinning;
	}
}

export const albums = new Albums();
