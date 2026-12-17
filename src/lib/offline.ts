/**
 * The last song list, playlists and album pins, kept on this device. The app opens with them
 * straight away while fresh ones load, and in the Android app they're what shows with no
 * connection. Each copy is marked with the account it belongs to and is never shown to another.
 */
import { accountId, onSignOut } from './auth';
import { COVER_CACHE } from './covers';

const PREFIX = 'noraebang:cache:';

export function saveOffline(key: string, data: unknown) {
	const owner = accountId();
	if (!owner) return;
	try {
		localStorage.setItem(PREFIX + key, JSON.stringify({ owner, data }));
	} catch {
		/* storage full or blocked: the list just loads from the server next time */
	}
}

export function readOffline(key: string): unknown {
	const owner = accountId();
	if (!owner) return null;
	try {
		const saved = JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null');
		return saved?.owner === owner ? (saved.data ?? null) : null;
	} catch {
		return null;
	}
}

onSignOut(async () => {
	for (const key of Object.keys(localStorage)) {
		if (key.startsWith(PREFIX)) localStorage.removeItem(key);
	}
	if ('caches' in globalThis) await caches.delete(COVER_CACHE);
});
