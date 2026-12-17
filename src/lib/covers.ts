/**
 * Cover links. The API signs them, so the same cover comes with a different link each time.
 * What stays the same is its path in the library bucket, plus a version when the cover has been
 * replaced (the API puts it in the link). Saved covers are filed under that, never the link.
 *
 * Also used by the service worker, so nothing here may need a page.
 */

/** Where the service worker keeps covers it has fetched (see src/service-worker). */
export const COVER_CACHE = 'noraebang-covers';

const FRESH_MARGIN_MS = 60 * 60 * 1000;

/** A cover's lasting identity, or null if it isn't one from the library (a local file or a
 * preview of one being uploaded). */
export function coverKey(link: string | undefined): string | null {
	if (!link || link.includes('/_capacitor_file_') || link.startsWith('blob:')) return null;
	try {
		const { pathname, searchParams } = new URL(link);
		const version = searchParams.get('response-content-disposition')?.match(/filename="(\w+)"/)?.[1];
		return version ? `${pathname}?v=${version}` : pathname;
	} catch {
		return null;
	}
}

/** Will this signed link still work for a good while? */
function isFresh(link: string): boolean {
	const { searchParams } = new URL(link);
	const t = searchParams.get('X-Amz-Date')?.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/);
	if (!t) return false;
	const signed = Date.UTC(+t[1], +t[2] - 1, +t[3], +t[4], +t[5], +t[6]);
	const lasts = Number(searchParams.get('X-Amz-Expires')) * 1000;
	return signed + lasts - Date.now() > FRESH_MARGIN_MS;
}

/** For a refreshed list: keeps the link already on screen for the same cover while it's good, so
 * pictures don't reload for nothing. */
export function keepLinks(shown: (string | undefined)[]) {
	const known = new Map<string, string>();
	for (const link of new Set(shown)) {
		const key = coverKey(link);
		if (key && link && isFresh(link)) known.set(key, link);
	}
	return (link: string | undefined) => known.get(coverKey(link) ?? '') ?? link;
}
