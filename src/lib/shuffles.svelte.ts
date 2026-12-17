/**
 * Which albums and playlists play shuffled. Remembered per album/playlist and synced to the
 * account, so it's the same on every device.
 *
 * A change applies at once and is kept on this device until the server has it, so a change made
 * offline is sent the next time the app loads.
 */
import { api } from './api';
import { accountId, onSignOut } from './auth';

const SHUFFLE_KEY = 'noraebang:shuffle';

const SOURCE_RE = /^(album:[0-9a-f]{16}|playlist:[0-9a-f]{20})$/;

class Shuffles {
	/** As the account has it. */
	#saved = $state<string[]>([]);
	/** Changes the server doesn't have yet: source -> on/off. */
	#unsaved = $state<Record<string, boolean>>({});
	#sending: Promise<void> | null = null;
	#changes = 0;

	constructor() {
		try {
			const kept = JSON.parse(localStorage.getItem(SHUFFLE_KEY) ?? 'null');
			if (Array.isArray(kept?.saved)) this.#saved = kept.saved;
			if (kept?.unsaved && typeof kept.unsaved === 'object') this.#unsaved = kept.unsaved;
		} catch {
			/* not in a browser, or storage blocked */
		}
		onSignOut(() => {
			this.#saved = [];
			this.#unsaved = {}; // unsent changes mustn't reach the next account
			this.#changes++;
			localStorage.removeItem(SHUFFLE_KEY);
		});
	}

	/** Only albums and playlists remember shuffle (not the whole library). */
	remembers(source: string | null | undefined): source is string {
		return !!source && SOURCE_RE.test(source);
	}

	isOn(source: string | null | undefined): boolean {
		if (!source) return false;
		return this.#unsaved[source] ?? this.#saved.includes(source);
	}

	set(source: string | null | undefined, on: boolean) {
		if (!this.remembers(source) || this.isOn(source) === on) return;
		this.#unsaved[source] = on;
		this.#changes++;
		this.#keep();
		void this.#send();
	}

	async load() {
		await this.#send();
		const before = this.#changes;
		try {
			const { sources } = await api<{ sources: string[] }>('/shuffle');
			if (this.#changes !== before) return; // changed while loading: ours is newer
			this.#saved = sources;
			this.#keep();
		} catch {
			/* offline: keep this device's copy */
		}
	}

	/** Send unsaved changes one at a time, so quick on/off taps arrive in order. */
	#send(): Promise<void> {
		this.#sending ??= this.#sendAll().finally(() => (this.#sending = null));
		return this.#sending;
	}

	async #sendAll() {
		for (;;) {
			const next = Object.entries(this.#unsaved)[0];
			if (!next) return;
			const [source, on] = next;
			const account = accountId();
			try {
				await api('/shuffle', {
					method: 'PUT',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ source, on })
				});
			} catch {
				return; // still unsaved: sent again on the next change or load
			}
			if (accountId() !== account) return; // signed out meanwhile
			const others = this.#saved.filter((s) => s !== source);
			this.#saved = on ? [...others, source] : others;
			// Changed again meanwhile? Then it stays unsaved and goes round once more.
			if (this.#unsaved[source] === on) delete this.#unsaved[source];
			this.#keep();
		}
	}

	#keep() {
		try {
			localStorage.setItem(SHUFFLE_KEY, JSON.stringify({ saved: this.#saved, unsaved: this.#unsaved }));
		} catch {
			/* storage blocked */
		}
	}
}

export const shuffles = new Shuffles();
