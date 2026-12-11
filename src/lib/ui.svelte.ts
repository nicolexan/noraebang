/** Small app-wide UI state: the "add to playlist" picker, the details editor, a toast message,
 * and player views. */

class Picker {
	/** Track IDs waiting to be added to a playlist; null when the picker is closed. */
	trackIds = $state<string[] | null>(null);
	open(trackIds: string[]) {
		this.trackIds = trackIds;
	}
	close() {
		this.trackIds = null;
	}
}

/** The "edit details" form: for one song, or every song on an album. While edit mode is on
 * (the pencil in the header), picking a song or album opens the form instead of playing it. */
export type EditTarget = { kind: 'track'; id: string } | { kind: 'album'; id: string };
class Editor {
	target = $state<EditTarget | null>(null);
	mode = $state(false);
	toggleMode() {
		this.mode = !this.mode;
	}
	editTrack(id: string) {
		this.target = { kind: 'track', id };
	}
	editAlbum(id: string) {
		this.target = { kind: 'album', id };
	}
	close() {
		this.target = null;
	}
}

class Toast {
	message = $state<string | null>(null);
	#timer: ReturnType<typeof setTimeout> | undefined;
	show(message: string, ms = 2600) {
		this.message = message;
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => (this.message = null), ms);
	}
}

/** Side panels (queue, "add songs" to a playlist) and the full-screen Now Playing view. */
class Views {
	#queue = $state(false);
	#addSongsTo = $state<string | null>(null);
	nowPlaying = $state(false);

	/** Queue side panel. Only one side panel is open at a time. */
	get queue() {
		return this.#queue;
	}
	set queue(open: boolean) {
		this.#queue = open;
		if (open) this.#addSongsTo = null;
	}

	/** Playlist ID whose "add songs" panel is open, or null. */
	get addSongsTo() {
		return this.#addSongsTo;
	}
	set addSongsTo(id: string | null) {
		this.#addSongsTo = id;
		if (id) this.#queue = false;
	}

	get sidePanel() {
		return this.#queue || this.#addSongsTo !== null;
	}
}

export const picker = new Picker();
export const editor = new Editor();
export const views = new Views();
export const toast = new Toast();
