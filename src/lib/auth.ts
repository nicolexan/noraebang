/**
 * Sign-in with Cognito + Google using the OAuth authorization-code flow with PKCE
 * (the right flow for a browser/mobile app: no client secret).
 *
 * Tokens live in localStorage so a sign-in survives reloads; the refresh token keeps the
 * session going for 30 days. The ID token is sent to the API because it carries the email
 * the API uses to find your library.
 *
 * In the Android app, sign-in/out open in the system browser (Google blocks web views) and
 * come back through noraebang://callback and noraebang://logout (see native.ts).
 */
import { config } from './config';
import { isNative, NATIVE_CALLBACK, NATIVE_LOGOUT, openInBrowser } from './native';

const SESSION_KEY = 'noraebang.session';
const PKCE_KEY = 'noraebang.pkce';
/** Who used this device last, to notice someone else signing in after a session ran out. */
const ACCOUNT_KEY = 'noraebang:account';
const EXPIRY_MARGIN_MS = 60_000;

export type Session = {
	idToken: string;
	accessToken: string;
	refreshToken: string;
	expiresAt: number;
};

export type Profile = { email: string; name?: string; picture?: string };

export class AuthError extends Error {
	constructor(
		message: string,
		public status = 0
	) {
		super(message);
	}
}

// ---------------------------------------------------------------- storage
function load(): Session | null {
	try {
		return JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null');
	} catch {
		return null;
	}
}

function save(session: Session) {
	localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clear() {
	localStorage.removeItem(SESSION_KEY);
}

export function isSignedIn(): boolean {
	return load() !== null;
}

// ---------------------------------------------------------------- PKCE helpers
function base64url(bytes: Uint8Array): string {
	let binary = '';
	for (const b of bytes) binary += String.fromCharCode(b);
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(bytes: number): string {
	return base64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

async function codeChallenge(verifier: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
	return base64url(new Uint8Array(digest));
}

const redirectUri = () => (isNative() ? NATIVE_CALLBACK : `${location.origin}/login/callback`);

/** Where the PKCE secret waits during sign-in. On the web: this tab only. In the app it must
 * survive Android pausing (or even closing) the app while the browser is open. */
const pkceStore = () => (isNative() ? localStorage : sessionStorage);

/** Only allow returning to a path on this site (never an open redirect). */
function safeReturnTo(path: unknown): string {
	return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : '/app';
}

// ---------------------------------------------------------------- flows
/** Redirect to Google sign-in (skipping Cognito's chooser page). */
export async function login(returnTo = '/app'): Promise<never> {
	const verifier = randomString(48);
	const state = randomString(16);
	pkceStore().setItem(PKCE_KEY, JSON.stringify({ verifier, state, returnTo: safeReturnTo(returnTo) }));

	const params = new URLSearchParams({
		response_type: 'code',
		client_id: config.clientId,
		redirect_uri: redirectUri(),
		scope: 'openid email profile',
		identity_provider: 'Google',
		state,
		code_challenge: await codeChallenge(verifier),
		code_challenge_method: 'S256'
	});
	const url = `${config.authDomain}/oauth2/authorize?${params}`;
	if (isNative()) await openInBrowser(url);
	else location.assign(url);
	return new Promise<never>(() => {}); // the page is navigating away (or waiting for the app link)
}

async function tokenRequest(body: Record<string, string>) {
	const res = await fetch(`${config.authDomain}/oauth2/token`, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({ client_id: config.clientId, ...body })
	});
	if (!res.ok) throw new AuthError(`token request failed (${res.status})`, res.status);
	return (await res.json()) as {
		id_token: string;
		access_token: string;
		refresh_token?: string;
		expires_in: number;
	};
}

/** Finish sign-in on /login/callback. Returns the path to continue to. */
export async function completeLogin(url: { searchParams: { get(name: string): string | null } }): Promise<string> {
	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	const saved = JSON.parse(pkceStore().getItem(PKCE_KEY) ?? 'null');
	pkceStore().removeItem(PKCE_KEY);

	if (!code || !saved || saved.state !== state) {
		throw new AuthError('This sign-in link is stale or was started in another tab.');
	}

	const tokens = await tokenRequest({
		grant_type: 'authorization_code',
		code,
		redirect_uri: redirectUri(),
		code_verifier: saved.verifier
	});
	save({
		idToken: tokens.id_token,
		accessToken: tokens.access_token,
		refreshToken: tokens.refresh_token ?? '',
		expiresAt: Date.now() + tokens.expires_in * 1000
	});
	const account = accountId();
	const last = localStorage.getItem(ACCOUNT_KEY);
	if (last && last !== account) await forgetEverything();
	if (account) localStorage.setItem(ACCOUNT_KEY, account);
	return safeReturnTo(saved.returnTo);
}

let refreshing: Promise<Session | null> | null = null;

async function doRefresh(): Promise<Session | null> {
	const session = load();
	if (!session?.refreshToken) return null;
	try {
		const tokens = await tokenRequest({
			grant_type: 'refresh_token',
			refresh_token: session.refreshToken
		});
		const next: Session = {
			...session,
			idToken: tokens.id_token,
			accessToken: tokens.access_token,
			expiresAt: Date.now() + tokens.expires_in * 1000
		};
		save(next);
		return next;
	} catch (err) {
		// Only a rejected refresh token ends the session; a network blip shouldn't sign you out.
		if (err instanceof AuthError && err.status >= 400 && err.status < 500) clear();
		return null;
	}
}

/** Refresh the tokens once, sharing the request between concurrent callers. */
export function refresh(): Promise<Session | null> {
	if (!refreshing) refreshing = doRefresh().finally(() => (refreshing = null));
	return refreshing;
}

/** A valid ID token, refreshed if it's about to expire. Null when signed out. */
export async function getIdToken(): Promise<string | null> {
	const session = load();
	if (!session) return null;
	if (session.expiresAt - Date.now() > EXPIRY_MARGIN_MS) return session.idToken;
	return (await refresh())?.idToken ?? null;
}

function claimsOf(session: Session | null) {
	if (!session) return null;
	try {
		const payload = session.idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
		const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0));
		return JSON.parse(new TextDecoder().decode(bytes));
	} catch {
		return null;
	}
}

/** Name/email/photo from the ID token (display only; the API does the real checks). */
export function profile(): Profile | null {
	const claims = claimsOf(load());
	return claims && { email: claims.email, name: claims.name, picture: claims.picture };
}

/** Whose library this is (an ID, not their email). Null when signed out. */
export function accountId(): string | null {
	return claimsOf(load())?.sub ?? null;
}

const signOutListeners = new Set<() => void | Promise<void>>();

/** Whatever keeps something of the signed-in person's (on the device or in memory) clears it
 * here, so the next person to sign in never sees it. */
export function onSignOut(forget: () => void | Promise<void>) {
	signOutListeners.add(forget);
}

async function forgetEverything() {
	const all = Promise.allSettled([...signOutListeners].map(async (forget) => forget()));
	await Promise.race([all, new Promise((done) => setTimeout(done, 1000))]);
}

export async function logout(): Promise<void> {
	clear();
	localStorage.removeItem(ACCOUNT_KEY);
	await forgetEverything();
	const params = new URLSearchParams({
		client_id: config.clientId,
		logout_uri: isNative() ? NATIVE_LOGOUT : `${location.origin}/`
	});
	const url = `${config.authDomain}/logout?${params}`;
	if (isNative()) void openInBrowser(url);
	else location.assign(url);
}
