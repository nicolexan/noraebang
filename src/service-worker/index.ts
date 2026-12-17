/**
 * Keeps covers on the device. Their links are signed and change every time, so the browser's own
 * cache would fetch them again; this files each one under its path and version instead, and
 * answers from there whatever the link. A saved cover shows even if its link has expired.
 *
 * Everything else (the app, the API, music) goes to the network as if this weren't here.
 */
import { COVER_CACHE, coverKey } from '#lib/covers.ts';

const sw = self as unknown as ServiceWorkerGlobalScope;

const MAX_COVERS = 600;
const COVER_PATH = /^\/users\/[^/]+\/(art|covers)\//;

/** Covers on their way, so one shown in several places at once is fetched once. */
const fetching = new Map<string, Promise<Response>>();

sw.addEventListener('install', () => void sw.skipWaiting());
sw.addEventListener('activate', (event) => event.waitUntil(sw.clients.claim()));

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (!url.hostname.endsWith('.amazonaws.com') || !COVER_PATH.test(url.pathname)) return;
	event.respondWith(cover(request));
});

async function cover(request: Request): Promise<Response> {
	try {
		// Filed as an address on this site; nothing is ever requested from it.
		const key = new URL(coverKey(request.url)!, sw.location.origin).href;
		const saved = await caches.match(key, { cacheName: COVER_CACHE });
		if (saved) return saved;
		let pending = fetching.get(key);
		if (!pending) {
			pending = download(request.url, key).finally(() => fetching.delete(key));
			fetching.set(key, pending);
		}
		return (await pending).clone();
	} catch {
		return fetch(request);
	}
}

async function download(link: string, key: string): Promise<Response> {
	const response = await fetch(link, { mode: 'cors', credentials: 'omit', cache: 'no-store' });
	if (response.ok) {
		try {
			const cache = await caches.open(COVER_CACHE);
			await cache.put(key, response.clone());
			const keys = await cache.keys(); // oldest first
			await Promise.all(keys.slice(0, -MAX_COVERS).map((old) => cache.delete(old)));
		} catch {
			/* storage full: still show it */
		}
	}
	return response;
}
