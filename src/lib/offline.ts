/**
 * The last song list, playlists and album pins, kept on the phone (Android app only) so the
 * library still shows when there's no connection: downloaded music stays playable offline.
 */
import { isNative } from './native';

const PREFIX = 'noraebang:cache:';

export function saveOffline(key: string, value: unknown) {
	if (!isNative()) return;
	try {
		localStorage.setItem(PREFIX + key, JSON.stringify(value));
	} catch {
		/* storage full: the app just won't have an offline copy */
	}
}

export function readOffline<T>(key: string): T | null {
	if (!isNative()) return null;
	try {
		return JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null');
	} catch {
		return null;
	}
}
