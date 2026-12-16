/**
 * Light/dark mode, the accent hue and painted backgrounds, saved per device. The inline script in app.html applies
 * the saved values before first paint; this keeps them in sync afterwards.
 * Until the user picks a mode, the app follows the system setting (and its changes).
 */
import { setSystemBarsDark } from './native';

const MODE_KEY = 'noraebang:theme';
const HUE_KEY = 'noraebang:hue';
const PAINT_KEY = 'noraebang:paint';
export const DEFAULT_HUE = 240; // the original light blue

type Mode = 'light' | 'dark';

function read(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}
function write(key: string, value: string | null) {
	try {
		if (value === null) localStorage.removeItem(key);
		else localStorage.setItem(key, value);
	} catch {
		/* private mode */
	}
}

class Theme {
	mode = $state<Mode>('light');
	hue = $state(DEFAULT_HUE);
	/** Paint bucket: the background takes the accent's colour too (see app.css). */
	paint = $state(false);
	#started = false;

	/** Pick up what app.html applied, and follow the system until the user chooses. */
	start() {
		if (this.#started || typeof document === 'undefined') return;
		this.#started = true;
		this.mode = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
		void setSystemBarsDark(this.mode === 'dark');
		this.paint = document.documentElement.dataset.paint === 'on';
		const saved = Number(read(HUE_KEY));
		if (read(HUE_KEY) !== null && Number.isFinite(saved)) this.hue = saved;

		const media = matchMedia('(prefers-color-scheme: dark)');
		media.addEventListener('change', (e) => {
			if (read(MODE_KEY) === null) this.#apply(e.matches ? 'dark' : 'light');
		});
	}

	toggleMode() {
		const next: Mode = this.mode === 'dark' ? 'light' : 'dark';
		write(MODE_KEY, next);
		this.#apply(next);
	}

	setHue(hue: number) {
		this.hue = Math.round(((hue % 360) + 360) % 360);
		document.documentElement.style.setProperty('--hue', String(this.hue));
		write(HUE_KEY, this.hue === DEFAULT_HUE ? null : String(this.hue));
		this.#browserBar();
	}

	togglePaint() {
		this.paint = !this.paint;
		if (this.paint) document.documentElement.dataset.paint = 'on';
		else delete document.documentElement.dataset.paint;
		write(PAINT_KEY, this.paint ? 'on' : null);
		this.#browserBar();
	}

	resetHue() {
		this.setHue(DEFAULT_HUE);
	}

	#apply(mode: Mode) {
		this.mode = mode;
		document.documentElement.dataset.theme = mode;
		this.#browserBar();
		void setSystemBarsDark(mode === 'dark');
	}

	/** The browser's own bar matches the page background (--bg in app.css; also in app.html). */
	#browserBar() {
		const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
		if (!meta) return;
		const dark = this.mode === 'dark';
		if (this.paint) meta.content = `oklch(${dark ? '0.23 0.047' : '0.91 0.045'} ${this.hue})`;
		else meta.content = dark ? '#0e0e10' : '#e9e9e7';
	}
}

export const theme = new Theme();
