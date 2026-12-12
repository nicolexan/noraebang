import { getIdToken, isSignedIn, login, refresh } from './auth';
import { config } from './config';

export class ApiError extends Error {
	constructor(
		public status: number,
		message: string
	) {
		super(message);
	}
}

const returnHere = () => location.pathname + location.search;

/** No token, but still signed in: the refresh couldn't reach the server (offline), not an
 * expired session, so don't send the user off to sign in (downloads keep playing). */
const offline = () => new ApiError(0, "Can't reach noraebang right now. Check your connection.");

/** Call the noraebang API as the signed-in user. Signs in again if the session has ended. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
	const send = (token: string) =>
		fetch(`${config.apiUrl}${path}`, {
			...init,
			headers: { ...init.headers, authorization: `Bearer ${token}` }
		});

	const token = await getIdToken();
	if (!token) {
		if (isSignedIn()) throw offline();
		return login(returnHere());
	}

	let res = await send(token);
	if (res.status === 401) {
		const session = await refresh();
		if (!session) {
			if (isSignedIn()) throw offline();
			return login(returnHere());
		}
		res = await send(session.idToken);
	}

	if (!res.ok) {
		const body = await res.json().catch(() => ({}));
		throw new ApiError(res.status, body.error ?? `request failed (${res.status})`);
	}
	return res.json() as Promise<T>;
}
