/**
 * Lock-screen / notification / headphone controls, the same way on the website and in the app.
 *
 * - Website: the browser's Media Session API (navigator.mediaSession).
 * - Android app: @capgo/capacitor-media-session. Besides the controls, while the state is
 *   "playing" it runs a media-playback foreground service, which is what keeps Android from
 *   freezing the app (and the music) when the screen locks or you switch apps.
 *
 * - Android app, also: our own Playback plugin (android/.../PlaybackPlugin.java) holds a wake lock
 *   and Wi-Fi lock while playing, so the phone doesn't doze off between songs when locked.
 *
 * The plugins are loaded only inside the app, so the website's bundle doesn't carry them.
 */
import { isNative } from './native';

export type Action =
	| 'play'
	| 'pause'
	| 'previoustrack'
	| 'nexttrack'
	| 'seekto'
	| 'seekbackward'
	| 'seekforward';
export type Handler = (details: { seekTime?: number | null; seekOffset?: number | null }) => void;
export type Metadata = { title: string; artist: string; album: string; artUrl?: string };
export type Position = { duration: number; position: number; playbackRate: number };

// Capacitor plugin objects are proxies that answer to *any* property, including `then`, so a
// Promise must never resolve to one directly (it would call a native "then" and hang forever).
// Each plugin is wrapped in a plain object; `use()` unwraps it.
type Plugin = typeof import('@capgo/capacitor-media-session').MediaSession;
type KeepAwake = { setActive(options: { active: boolean }): Promise<void> };
type Boxed<T> = Promise<{ plugin: T }>;

let mediaSession: Boxed<Plugin> | null = null;
let keepAwake: Boxed<KeepAwake> | null = null;

/** The native media session plugin inside the app; null on the website. */
const native = (): Boxed<Plugin> | null => {
	if (!isNative()) return null;
	mediaSession ??= import('@capgo/capacitor-media-session').then((m) => ({ plugin: m.MediaSession }));
	return mediaSession;
};
const playbackPlugin = (): Boxed<KeepAwake> =>
	(keepAwake ??= import('@capacitor/core').then(({ registerPlugin }) => ({
		plugin: registerPlugin<KeepAwake>('Playback')
	})));

const web = () =>
	!isNative() && typeof navigator !== 'undefined' && 'mediaSession' in navigator
		? navigator.mediaSession
		: null;

/** Native calls can fail (e.g. artwork that won't load); the controls are a nicety. */
const quietly = (p: Promise<unknown>) => void p.catch(() => {});

export function setActionHandlers(handlers: [Action, Handler][]) {
	const app = native();
	if (app) {
		quietly(
			app.then(({ plugin: ms }) =>
				Promise.all(handlers.map(([action, h]) => ms.setActionHandler({ action }, (d) => h(d))))
			)
		);
		return;
	}
	const ms = web();
	if (!ms) return;
	for (const [action, handler] of handlers) {
		try {
			ms.setActionHandler(action, (d) => handler(d));
		} catch {
			/* action not supported by this browser */
		}
	}
}

/** A cover saved on the phone, as a data: URL: the native lock screen can't open the app's
 * local file addresses, but it can decode image data. */
async function asDataUrl(url: string): Promise<string> {
	const blob = await (await fetch(url)).blob();
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}

export function setMetadata(m: Metadata) {
	const artwork = m.artUrl ? [{ src: m.artUrl, sizes: '512x512' }] : [];
	const app = native();
	if (app) {
		const text = { title: m.title, artist: m.artist, album: m.album };
		quietly(
			app.then(async ({ plugin: ms }) => {
				let art = artwork;
				if (m.artUrl?.includes('/_capacitor_file_')) {
					art = [{ src: await asDataUrl(m.artUrl).catch(() => ''), sizes: '512x512' }].filter((a) => a.src);
				}
				await ms.setMetadata({ ...text, artwork: art });
			})
		);
		return;
	}
	const ms = web();
	if (ms) ms.metadata = new MediaMetadata({ title: m.title, artist: m.artist, album: m.album, artwork });
}

/** "playing" also keeps the Android app running in the background; "paused" lets it rest. */
export function setPlaybackState(state: 'playing' | 'paused' | 'none') {
	const app = native();
	if (app) {
		quietly(app.then(({ plugin: ms }) => ms.setPlaybackState({ playbackState: state })));
		quietly(playbackPlugin().then(({ plugin }) => plugin.setActive({ active: state === 'playing' })));
		return;
	}
	const ms = web();
	if (ms) ms.playbackState = state;
}

export function setPosition(p: Position) {
	const app = native();
	if (app) {
		quietly(app.then(({ plugin: ms }) => ms.setPositionState(p)));
		return;
	}
	try {
		web()?.setPositionState(p);
	} catch {
		/* ignore */
	}
}
