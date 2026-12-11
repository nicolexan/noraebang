/** Human-readable name and link for where the queue came from ("library", "playlist:<id>", "album:<id>"). */
import { albums } from './albums.svelte';
import { playlists } from './playlists.svelte';

export function describeSource(source: string | null): { label: string; href: string } | null {
	if (!source) return null;
	if (source === 'library') return { label: 'Library', href: '/app' };
	const [kind, id] = source.split(':');
	if (kind === 'playlist') {
		const p = playlists.get(id);
		return p ? { label: p.name, href: `/app/playlists/${id}` } : null;
	}
	if (kind === 'album') {
		const a = albums.get(id);
		return a ? { label: a.title, href: `/app/albums/${id}` } : null;
	}
	return null;
}
