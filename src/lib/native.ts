/**
 * Android app (Capacitor) glue. The native bridge sets window.Capacitor before the page loads,
 * so isNative() works without importing Capacitor; the plugins themselves are loaded only
 * inside the app (dynamic imports), so the website's bundle doesn't carry them.
 */
import { goto } from '$app/navigation';

/** Where Cognito sends the browser back to the app after signing in / out. */
export const NATIVE_CALLBACK = 'noraebang://callback';
export const NATIVE_LOGOUT = 'noraebang://logout';

/** True inside the Android app. */
export function isNative(): boolean {
	if (typeof window === 'undefined') return false;
	const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
	return cap?.isNativePlatform?.() ?? false;
}

/**
 * Open a page in the system browser (a Chrome tab). Google doesn't allow signing in inside an
 * app's built-in web view, so sign-in and sign-out happen there.
 */
export async function openInBrowser(url: string): Promise<void> {
	const { Browser } = await import('@capacitor/browser');
	await Browser.open({ url });
}

/** Handle noraebang:// links: the browser hands sign-in (or sign-out) back to the app. */
async function handleLink(url: string) {
	const isCallback = url.startsWith(NATIVE_CALLBACK);
	if (!isCallback && !url.startsWith(NATIVE_LOGOUT)) return;
	try {
		const { Browser } = await import('@capacitor/browser');
		await Browser.close();
	} catch {
		/* the tab may already be gone */
	}
	if (isCallback) {
		// The usual callback page finishes signing in (code exchange, errors, the allowlist page).
		await goto(`/login/callback${new URL(url).search}`, { replaceState: true });
	} else {
		await goto('/', { replaceState: true });
	}
}

let started = false;

/** Call once at startup (inside the app only). */
export async function startNative(): Promise<void> {
	if (started || !isNative()) return;
	started = true;
	const { App } = await import('@capacitor/app');
	await App.addListener('appUrlOpen', ({ url }) => void handleLink(url));
	// Opened by the link itself (the app had been closed while the browser was up).
	const launch = await App.getLaunchUrl();
	if (launch?.url) await handleLink(launch.url);
}

/** Status/navigation bar icons: light on the dark theme, dark on the light one. */
export async function setSystemBarsDark(dark: boolean): Promise<void> {
	if (!isNative()) return;
	try {
		const { SystemBars, SystemBarsStyle } = await import('@capacitor/core');
		await SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
	} catch {
		/* older app build without the plugin */
	}
}
