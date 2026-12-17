/**
 * A list from the API that opens instantly: this device's saved copy is shown first, then
 * refreshed from the server. If the server can't be reached, the saved copy stays.
 */
import { accountId, onSignOut } from './auth';
import { readOffline, saveOffline } from './offline';

// Cover links from the API expire after a few hours; refresh well before that.
const STALE_AFTER_MS = 45 * 60 * 1000;

type Options<T> = {
	/** What the saved copy is called. */
	key: string;
	fetch: () => Promise<T>;
	/** Put the list on screen. */
	show: (data: T) => void;
	/** What's on screen once signed out. */
	empty: T;
	/** Adjust a fresh copy using the one it replaces. */
	merge?: (fresh: T, previous: T) => T;
	/** A smaller form to save, if there is one. */
	pack?: (data: T) => unknown;
	unpack?: (saved: unknown) => T;
	failed: string;
};

export class SyncedList<T> {
	loading = $state(false);
	error = $state<string | null>(null);
	#loaded = $state(false); // reactive: pages opened directly wait on it
	/** The list as the server has it: no unsaved edits, no addresses of files on the phone. */
	#data: T | null = null;
	#freshAt = 0;
	#inflight: Promise<void> | null = null;
	/** Changes still being saved to the server. */
	#saving = new Set<Promise<unknown>>();
	/** Changes the server confirmed while a refresh was on its way (which may predate them). */
	#since: ((data: T) => T)[] = [];
	#options: Options<T>;

	constructor(options: Options<T>) {
		this.#options = options;
		// The Android app isn't reloaded on sign-out, so what's in memory has to go too.
		onSignOut(() => {
			this.#data = null;
			this.#freshAt = 0;
			this.#inflight = null;
			this.#since = [];
			this.#loaded = this.loading = false;
			this.error = null;
			options.show(options.empty);
		});
	}

	/** There's a list to show (maybe the saved one, with a refresh under way). */
	get loaded() {
		return this.#loaded;
	}

	/** Show the list, refreshing it unless it's fresh already (or always, if forced). */
	load(force = false): Promise<void> {
		if (this.#inflight) return this.#inflight;
		if (!this.#loaded) this.#open();
		if (!force && Date.now() - this.#freshAt < STALE_AFTER_MS) return Promise.resolve();
		const run = this.#refresh().finally(() => {
			if (this.#inflight === run) this.#inflight = null;
		});
		this.#inflight = run;
		return run;
	}

	/** Show the current copy again (e.g. covers saved on the phone have changed). */
	redraw() {
		if (this.#data) this.#options.show(this.#data);
	}

	/** The server confirmed a change: keep it in the saved copy (the caller has shown it). */
	confirm(change: (data: T) => T) {
		if (this.#inflight) this.#since.push(change);
		if (this.#data) this.#keep(change(this.#data));
	}

	/** Run something that shows a change and saves it, holding off a refresh until it's done so
	 * an older list doesn't undo it on screen. */
	change<R>(save: () => Promise<R>): Promise<R> {
		const run = save();
		this.#saving.add(run);
		const done = () => this.#saving.delete(run);
		run.then(done, done);
		return run;
	}

	#open() {
		const saved = readOffline(this.#options.key);
		if (!saved) return;
		try {
			const data = this.#options.unpack ? this.#options.unpack(saved) : (saved as T);
			this.#options.show(data);
			this.#data = data;
			this.#loaded = true;
		} catch {
			/* not a copy this version understands: wait for the server */
		}
	}

	#keep(data: T) {
		this.#data = data;
		saveOffline(this.#options.key, this.#options.pack ? this.#options.pack(data) : data);
	}

	async #refresh() {
		const account = accountId();
		this.loading = true;
		this.error = null;
		this.#since = [];
		try {
			let data: T = await this.#options.fetch();
			while (this.#saving.size) await Promise.allSettled([...this.#saving]);
			if (accountId() !== account) return; // signed out meanwhile: not this person's list
			for (const change of this.#since) data = change(data);
			if (this.#data && this.#options.merge) data = this.#options.merge(data, this.#data);
			this.#options.show(data);
			this.#keep(data);
			this.#loaded = true;
			this.#freshAt = Date.now();
		} catch (err) {
			if (accountId() !== account) return;
			this.error = err instanceof Error ? err.message : this.#options.failed;
		} finally {
			if (accountId() === account) this.loading = false;
		}
	}
}
