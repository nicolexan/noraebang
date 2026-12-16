/**
 * The font for titles (page names, albums, playlists, the song in Now Playing), picked in the
 * theme menu and saved per device. app.html applies the saved one before first paint; the fonts
 * themselves are in app.css (built by scripts/title-fonts.py).
 *
 * Not every font has every letter (accents, Korean…). Rather than mixing two fonts in one title,
 * a title with a missing letter is shown in the default font: see `covers`.
 */
const FONT_KEY = 'noraebang:font';

/** The Latin letters and symbols each font has (printed by scripts/title-fonts.py). */
const BATANG = /^[\u0020-\u007e\u00a0-\u017e\u2010\u2013-\u2016\u2018-\u201a\u201c-\u201e\u2020-\u2023\u2025-\u2026\u2030\u2032-\u2033\u2039-\u203a\u20ac\u2122]$/;
const DOHYEON = /^[\u0020-\u007e\u00a0\u00a2-\u00a5\u00a7\u00a9\u00af-\u00b3\u00b6\u00b9\u00bc-\u00be\u00d7\u00f7\u2018-\u2019\u201c-\u201d\u2020-\u2021\u2030\u2032-\u2033\u2122]$/;
const PEN = /^[\u0020-\u007e\u00a2-\u00a3\u00a5\u00a7\u00a9\u00b0-\u00b1\u00b6\u00d7\u00f7\u2018-\u2019\u201c-\u201d\u2020-\u2021\u2030\u2122]$/;
const MYEONGJO = /^[\u0020-\u007e\u00a0-\u00a7\u00a9-\u00ae\u00b0-\u00b3\u00b5-\u00b7\u00b9-\u00bf\u00c6\u00d0\u00d7-\u00d8\u00de-\u00df\u00e6\u00f0\u00f7-\u00f8\u00fe\u0111\u0126-\u0127\u0132-\u0133\u0138\u013f-\u0142\u014a-\u014b\u0152-\u0153\u0166-\u0167\u2013-\u2014\u2016\u2018-\u2022\u2025-\u2026\u2030\u2032-\u2036\u2039-\u203a\u20ac\u2122]$/;
const SCRIPT = /^[\u0020-\u007e\u00a0-\u00ac\u00ae-\u0148\u014a-\u017e\u2010-\u2011\u2013-\u2015\u2018-\u201a\u201c-\u201e\u2020-\u2022\u2026\u2030\u2032-\u2033\u2039-\u203a\u20ac\u2122]$/;
const FLOURISH = /^[\u0020-\u007e\u00a1-\u00ac\u00ae-\u00ff\u0131\u0141-\u0142\u0152-\u0153\u0160-\u0161\u0178\u017d-\u017e\u2013-\u2014\u2018-\u201a\u201c-\u201e\u2020\u2022\u2026\u2030\u2039-\u203a\u20ac\u2122]$/;
const HAND = /^[\u0020-\u007e\u2018-\u2019\u201c-\u201d\u2025-\u2026]$/;

/** `key` is also the [data-font] value and the --font-<key> variable in app.css. */
export const TITLE_FONTS = [
	{ key: 'default', label: 'Default', letters: null, korean: true },
	{ key: 'hand', label: 'Handwritten', letters: HAND, korean: true },
	{ key: 'pen', label: 'Pen', letters: PEN, korean: true },
	{ key: 'dohyeon', label: 'Do Hyeon', letters: DOHYEON, korean: true },
	{ key: 'batang', label: 'Batang', letters: BATANG, korean: true },
	{ key: 'myeongjo', label: 'Myeongjo', letters: MYEONGJO, korean: true },
	{ key: 'script', label: 'Script', letters: SCRIPT, korean: false },
	{ key: 'flourish', label: 'Flourish', letters: FLOURISH, korean: false }
] as const;
export type TitleFontKey = (typeof TITLE_FONTS)[number]['key'];

/** The 2,350 everyday Korean syllables (KS X 1001) the Korean fonts are trimmed to. */
let syllables: Set<string> | null = null;
function isCommonKorean(ch: string): boolean {
	if (!syllables) {
		const decoder = new TextDecoder('euc-kr');
		syllables = new Set();
		for (let a = 0xb0; a < 0xc9; a++)
			for (let b = 0xa1; b < 0xff; b++) syllables.add(decoder.decode(new Uint8Array([a, b])));
	}
	return syllables.has(ch);
}

class TitleFont {
	key = $state<TitleFontKey>('default');
	current = $derived(TITLE_FONTS.find((f) => f.key === this.key) ?? TITLE_FONTS[0]);

	constructor() {
		if (typeof document === 'undefined') return;
		const applied = document.documentElement.dataset.font;
		this.key = TITLE_FONTS.find((f) => f.key === applied)?.key ?? 'default';
	}

	set(key: TitleFontKey) {
		this.key = key;
		if (key === 'default') delete document.documentElement.dataset.font;
		else document.documentElement.dataset.font = key;
		try {
			if (key === 'default') localStorage.removeItem(FONT_KEY);
			else localStorage.setItem(FONT_KEY, key);
		} catch {
			/* storage blocked */
		}
	}

	/** Does the chosen font have every letter of this title? If not, give it class="plain-title". */
	covers(title: string): boolean {
		const { letters, korean } = this.current;
		if (!letters) return true;
		return [...title.normalize('NFC')].every(
			(ch) => letters.test(ch) || (korean && ch >= '가' && ch <= '힣' && isCommonKorean(ch))
		);
	}
}

export const titleFont = new TitleFont();
