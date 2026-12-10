/** Small app-wide UI state: the "add to playlist" picker and a toast message. */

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

export const picker = new Picker();
export const toast = new Toast();
