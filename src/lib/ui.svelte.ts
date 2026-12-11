/** Small app-wide UI state: the "add to playlist" picker, a toast message, and player views. */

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

class Toast {
	message = $state<string | null>(null);
	#timer: ReturnType<typeof setTimeout> | undefined;
	show(message: string, ms = 2600) {
		this.message = message;
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => (this.message = null), ms);
	}
}

/** The queue side panel and the full-screen Now Playing view. */
class Views {
	queue = $state(false);
	nowPlaying = $state(false);
}

export const picker = new Picker();
export const views = new Views();
export const toast = new Toast();
