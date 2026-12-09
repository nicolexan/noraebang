import { getIdToken, login, refresh } from './auth';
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

/** Call the noraebang API as the signed-in user. Signs in again if the session has ended. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
	const send = (token: string) =>
		fetch(`${config.apiUrl}${path}`, {
			...init,
			headers: { ...init.headers, authorization: `Bearer ${token}` }
		});

	const token = await getIdToken();
	if (!token) return login(returnHere());

	let res = await send(token);
	if (res.status === 401) {
		const session = await refresh();
		if (!session) return login(returnHere());
		res = await send(session.idToken);
	}

	if (!res.ok) {
		const body = await res.json().catch(() => ({}));
		throw new ApiError(res.status, body.error ?? `request failed (${res.status})`);
	}
	return res.json() as Promise<T>;
}
