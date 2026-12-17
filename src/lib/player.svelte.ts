/**
 * The one audio player for the whole app. It lives outside any page component, so music
 * keeps playing while you move between pages.
 *
 * Audio streams straight from S3 through short-lived presigned links fetched from the API.
 * Links are cached until shortly before they expire, the next track's link is fetched
 * ahead of time, and an expired link is replaced transparently (resuming where it was).
 */
import { api } from './api';
import { accountId, onSignOut } from './auth';
import { downloads } from './downloads.svelte';
import { library } from './library.svelte';
import * as session from './media-session';
import { shuffles } from './shuffles.svelte';
import type { Track } from './types';

type StreamLink = { url: string; expiresAt: number };

const LINK_MARGIN_MS = 5 * 60 * 1000;
const VOLUME_KEY = 'noraebang:volume';
const RECENT_KEY = 'noraebang:recent';
const REPEAT_KEY = 'noraebang:repeat';

/** off · repeat the whole list (playlist, album…) · repeat the current song. */
export type RepeatMode = 'off' | 'all' | 'one';
const REPEAT_MODES: RepeatMode[] = ['off', 'all', 'one'];
const RECENT_MAX = 30; // the panel only shows as many as fit on screen; keep a few spare
const RESTART_THRESHOLD_S = 3; // "previous" restarts the song if we're past this point

/** Fisher–Yates shuffle (returns a new array). */
function shuffled<T>(items: T[]): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

class Player {
	queue = $state<Track[]>([]);
	index = $state(-1);
	shuffle = $state(false);
	playing = $state(false);
	buffering = $state(false);
	currentTime = $state(0);
	duration = $state(0);
	error = $state<string | null>(null);
	/** 0–1, remembered on this device. */
	volume = $state(1);
	muted = $state(false);
	/** IDs of songs that started playing, newest first (this device only). */
	recent = $state<string[]>([]);

	/** Where the queue came from, e.g. "library" or "playlist:<id>". */
	source = $state<string | null>(null);
	/** The list on screen right now (an album, a playlist, the Library as filtered). */
	#onScreen = $state.raw<{ source: string; tracks: Track[] } | null>(null);

	current = $derived<Track | null>(this.queue[this.index] ?? null);
	repeat = $state<RepeatMode>('off');
	/** Something to skip to: the next song, or (repeating the list) back to the first one. */
	hasNext = $derived(
		this.index < this.queue.length - 1 || (this.repeat === 'all' && this.queue.length > 0)
	);

	#audio: HTMLAudioElement | null = null;
	#links = new Map<string, StreamLink>();
	#loadToken = 0;
	#retriedTrack: string | null = null;
	/** Swapping in the next song: the element pauses for a moment, which isn't a real pause. */
	#switching = false;
	#original: Track[] = []; // the list as given, so shuffle can be turned off again

	constructor() {
		try {
			const saved = parseFloat(localStorage.getItem(VOLUME_KEY) ?? '');
			if (saved >= 0 && saved <= 1) this.volume = saved;
			const recent = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
			if (Array.isArray(recent)) this.recent = recent.filter((id) => typeof id === 'string');
			const repeat = localStorage.getItem(REPEAT_KEY) as RepeatMode | null;
			if (repeat && REPEAT_MODES.includes(repeat)) this.repeat = repeat;
		} catch {
			/* not in a browser, or storage blocked */
		}
		library.onRefresh = (tracks) => this.#refreshCovers(tracks);
		onSignOut(() => {
			this.#loadToken++; // drop a song that's still loading
			this.#audio?.pause();
			this.#audio?.removeAttribute('src');
			this.queue = [];
			this.#original = [];
			this.index = -1;
			this.source = null;
			this.buffering = false;
			this.#links.clear();
			this.recent = [];
			localStorage.removeItem(RECENT_KEY);
		});
	}

	// ------------------------------------------------------------ public controls
	/**
	 * Replace the queue with `tracks` and start playing. With shuffle on, the chosen song
	 * plays first and the rest follow in random order; startIndex -1 means "any song".
	 * Unless told otherwise, an album or playlist uses its remembered shuffle setting.
	 */
	playQueue(
		tracks: Track[],
		startIndex = 0,
		opts: { shuffle?: boolean; source?: string } = {}
	) {
		if (!tracks.length) return;
		if (opts.shuffle !== undefined) this.shuffle = opts.shuffle;
		else if (shuffles.remembers(opts.source)) this.shuffle = shuffles.isOn(opts.source);
		this.source = opts.source ?? null;
		this.#original = [...tracks];
		if (this.shuffle) {
			const first = tracks[startIndex] ?? tracks[Math.floor(Math.random() * tracks.length)];
			this.queue = [first, ...shuffled(tracks.filter((t) => t.id !== first.id))];
			void this.#load(0, true);
		} else {
			this.queue = [...tracks];
			void this.#load(Math.max(0, startIndex), true);
		}
	}

	/** What the bar's play/shuffle buttons start when idle: the list on screen, else the library. */
	get context(): { source: string; tracks: Track[] } {
		return this.#onScreen ?? { source: 'library', tracks: library.tracks };
	}

	/** Pages call this in an $effect with the list they show, so the idle player bar can start
	 * it. Returns the cleanup for when the page closes. */
	setContext(source: string, tracks: Track[]) {
		const shown = { source, tracks };
		this.#onScreen = shown;
		return () => {
			if (this.#onScreen === shown) this.#onScreen = null;
		};
	}

	/** Start the on-screen list: shuffled if asked to, or if it's remembered that way. The
	 * library always starts shuffled. */
	playContext(shuffle: boolean) {
		const { source, tracks } = this.context;
		if (shuffle) shuffles.set(source, true);
		const on = shuffle || !shuffles.remembers(source) || shuffles.isOn(source);
		this.playQueue(tracks, on ? -1 : 0, { shuffle: on, source });
	}

	/** An album or playlist's Play button: pause/resume if it's playing, otherwise start it
	 * (from any song when shuffled, else from the top). */
	playOrPause(tracks: Track[], source: string) {
		if (this.isPlayingFrom(source)) this.toggle();
		else this.playQueue(tracks, shuffles.isOn(source) ? -1 : 0, { source });
	}

	/** Is this album or playlist playing shuffled, or set to when it's next played? */
	isShuffled(source: string) {
		return this.isPlayingFrom(source) ? this.shuffle : shuffles.isOn(source);
	}

	/** An album or playlist's Shuffle button: remembered, and applied now if it's playing. */
	toggleShuffleOf(source: string) {
		if (this.isPlayingFrom(source)) this.toggleShuffle();
		else shuffles.set(source, !shuffles.isOn(source));
	}

	/** True while `source` is the list being played. */
	isPlayingFrom(source: string) {
		return this.source === source && this.current !== null;
	}

	/**
	 * The list `source` was played from has been reordered (e.g. a playlist drag). If it's
	 * playing in order, what comes next follows the new order; the current song keeps playing.
	 */
	reorderSource(source: string, tracks: Track[]) {
		if (this.source !== source) return;
		this.#original = [...tracks];
		const current = this.current;
		if (this.shuffle || !current) return;
		this.queue = [...tracks];
		this.index = Math.max(0, this.queue.findIndex((t) => t.id === current.id));
		const upcoming = this.queue[this.index + 1];
		if (upcoming) void this.#link(upcoming).catch(() => {});
	}

	/** Song details were edited: show the new ones wherever the song is queued. Playback
	 * carries on untouched (the audio file and its ID don't change). */
	updateTracks(updated: Track[]) {
		const byId = new Map(updated.map((t) => [t.id, t]));
		const swap = (list: Track[]) => list.map((t) => byId.get(t.id) ?? t);
		if (this.queue.some((t) => byId.has(t.id))) this.queue = swap(this.queue);
		this.#original = swap(this.#original);
		if (this.current && byId.has(this.current.id)) this.#updateMetadata();
	}

	/** The library was refreshed: queued songs take over its cover links (theirs may be from a
	 * list saved days ago). */
	#refreshCovers(tracks: Track[]) {
		if (!this.queue.length) return;
		const links = new Map(tracks.map((t) => [t.id, t.artUrl]));
		const moved = this.#original
			.concat(this.queue)
			.filter((t) => links.has(t.id) && links.get(t.id) !== t.artUrl);
		if (moved.length) this.updateTracks(moved.map((t) => ({ ...t, artUrl: links.get(t.id) })));
	}

	/** Turn shuffle on/off without interrupting the current song (and remember it for the
	 * album or playlist that's playing). */
	toggleShuffle() {
		this.shuffle = !this.shuffle;
		shuffles.set(this.source, this.shuffle);
		const current = this.current;
		if (!current) return;
		if (this.shuffle) {
			this.queue = [current, ...shuffled(this.#original.filter((t) => t.id !== current.id))];
			this.index = 0;
		} else {
			this.queue = [...this.#original];
			this.index = Math.max(0, this.queue.findIndex((t) => t.id === current.id));
		}
		const upcoming = this.queue[this.index + 1];
		if (upcoming) void this.#link(upcoming).catch(() => {});
	}

	/** Jump to a song further along the queue (from the queue panel). */
	playAt(index: number) {
		if (index >= 0 && index < this.queue.length) void this.#load(index, true);
	}

	/** Play a song right now (e.g. from Recently played), keeping the rest of the queue after it. */
	playNow(track: Track) {
		if (!this.current) {
			this.playQueue([track], 0);
			return;
		}
		if (this.current.id === track.id) {
			this.seek(0);
			void this.#audio?.play();
			return;
		}
		// If it's already coming up later, move it rather than queueing it twice.
		const at = this.index + 1;
		const later = this.queue.slice(at).filter((t) => t.id !== track.id);
		this.queue = [...this.queue.slice(0, at), track, ...later];
		void this.#load(at, true);
	}

	/**
	 * Recently played is synced to the account (so it follows you between devices); this
	 * device keeps a copy so the list shows instantly and survives being offline.
	 */
	async loadRecent() {
		try {
			const account = accountId();
			const { trackIds } = await api<{ trackIds: string[] }>('/recent');
			if (accountId() === account) this.#setRecent(trackIds);
		} catch {
			/* offline: keep this device's copy */
		}
	}

	#remember(id: string) {
		if (this.recent[0] === id) return;
		this.#setRecent([id, ...this.recent.filter((r) => r !== id)]);
		void api('/recent', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ trackId: id })
		}).catch(() => {});
	}

	#setRecent(ids: string[]) {
		this.recent = ids.slice(0, RECENT_MAX);
		try {
			localStorage.setItem(RECENT_KEY, JSON.stringify(this.recent));
		} catch {
			/* private mode */
		}
	}

	/** Take an upcoming song out of the queue (the playlist itself is unchanged). */
	removeAt(index: number) {
		if (index <= this.index || index >= this.queue.length) return;
		const [gone] = this.queue.splice(index, 1);
		this.#original = this.#original.filter((t) => t.id !== gone.id);
	}

	setVolume(v: number) {
		this.volume = Math.min(1, Math.max(0, v));
		this.muted = this.volume === 0;
		this.#applyVolume();
		try {
			localStorage.setItem(VOLUME_KEY, String(this.volume));
		} catch {
			/* private mode */
		}
	}

	toggleMute() {
		if (this.muted && this.volume === 0) this.volume = 0.5;
		this.muted = !this.muted;
		this.#applyVolume();
	}

	#applyVolume() {
		if (!this.#audio) return;
		this.#audio.volume = this.volume;
		this.#audio.muted = this.muted;
	}

	toggle() {
		const audio = this.#audio;
		if (!audio || !this.current) return;
		if (audio.paused) void audio.play().catch(() => {});
		else audio.pause();
	}

	next() {
		if (this.index < this.queue.length - 1) void this.#load(this.index + 1, true);
		else if (this.repeat === 'all' && this.queue.length) void this.#load(0, true); // wrap around
	}

	/** Repeat button: off → the whole list → this song → off. */
	cycleRepeat() {
		this.repeat = REPEAT_MODES[(REPEAT_MODES.indexOf(this.repeat) + 1) % REPEAT_MODES.length];
		try {
			localStorage.setItem(REPEAT_KEY, this.repeat);
		} catch {
			/* storage blocked */
		}
	}

	prev() {
		if (this.currentTime > RESTART_THRESHOLD_S || this.index <= 0) this.seek(0);
		else void this.#load(this.index - 1, true);
	}

	seek(seconds: number) {
		if (!this.#audio) return;
		const t = Math.max(0, Math.min(seconds, this.duration || seconds));
		this.#audio.currentTime = t;
		this.currentTime = t;
		this.#syncPosition();
	}

	// ------------------------------------------------------------ internals
	#element(): HTMLAudioElement {
		if (this.#audio) return this.#audio;
		const audio = new Audio();
		audio.preload = 'auto';
		audio.addEventListener('timeupdate', () => (this.currentTime = audio.currentTime));
		audio.addEventListener('durationchange', () => {
			if (Number.isFinite(audio.duration)) this.duration = audio.duration;
			this.#syncPosition();
		});
		audio.addEventListener('play', () => {
			this.playing = true;
			this.#switching = false;
			session.setPlaybackState('playing');
			this.#tick();
		});
		audio.addEventListener('pause', () => {
			this.playing = false;
			// Between songs the element pauses for a moment; only report a real pause, so the
			// Android app isn't allowed to fall asleep while it moves on to the next song.
			if (!audio.ended && !this.#switching) session.setPlaybackState('paused');
		});
		audio.addEventListener('waiting', () => (this.buffering = true));
		audio.addEventListener('playing', () => {
			this.buffering = false;
			this.error = null;
		});
		audio.addEventListener('canplay', () => (this.buffering = false));
		audio.addEventListener('seeked', () => this.#syncPosition());
		audio.addEventListener('ended', () => {
			if (this.repeat === 'one') {
				audio.currentTime = 0;
				void audio.play().catch(() => {});
			} else if (this.hasNext) this.next();
			else {
				this.playing = false;
				session.setPlaybackState('paused');
			}
		});
		audio.addEventListener('error', () => this.#recover());
		this.#audio = audio;
		this.#applyVolume();
		this.#setupMediaSession();
		return audio;
	}

	/**
	 * 'timeupdate' only fires ~4 times a second, which makes the seek slider jump. While
	 * playing, read the position every animation frame instead (stops by itself on pause,
	 * and browsers don't run animation frames for hidden tabs).
	 */
	#ticking = false;
	#tick() {
		if (this.#ticking) return;
		this.#ticking = true;
		const step = () => {
			const audio = this.#audio;
			if (!audio || audio.paused) {
				this.#ticking = false;
				return;
			}
			this.currentTime = audio.currentTime;
			requestAnimationFrame(step);
		};
		requestAnimationFrame(step);
	}

	async #link(track: Track): Promise<string> {
		// Downloaded to the phone: play the file (works offline, no streaming link needed).
		const local = downloads.localUrl(track.id);
		if (local) return local;
		const cached = this.#links.get(track.id);
		if (cached && cached.expiresAt - Date.now() > LINK_MARGIN_MS) return cached.url;
		const { url, expiresIn } = await api<{ url: string; expiresIn: number }>(
			`/tracks/${track.id}/stream`
		);
		this.#links.set(track.id, { url, expiresAt: Date.now() + expiresIn * 1000 });
		return url;
	}

	async #load(index: number, autoplay: boolean, resumeAt = 0) {
		const track = this.queue[index];
		if (!track) return;
		const token = ++this.#loadToken;
		const audio = this.#element();

		this.index = index;
		this.error = null;
		this.buffering = true;
		this.currentTime = resumeAt;
		this.duration = track.durationSec ?? 0;
		if (resumeAt === 0) this.#retriedTrack = null;
		if (autoplay) this.#remember(track.id);
		this.#updateMetadata();

		try {
			const url = await this.#link(track);
			if (token !== this.#loadToken) return; // the user already picked another song
			this.#switching = autoplay && !audio.paused;
			audio.src = url;
			if (resumeAt > 0) {
				audio.addEventListener('loadedmetadata', () => (audio.currentTime = resumeAt), {
					once: true
				});
			}
			if (autoplay) await audio.play();
		} catch (err) {
			if (token !== this.#loadToken) return;
			this.#switching = false;
			this.buffering = false;
			// Autoplay can be blocked until the user interacts; that's not a real error.
			if (err instanceof DOMException && err.name === 'NotAllowedError') return;
			this.error = 'Could not play this song.';
		}

		const upcoming = this.queue[index + 1];
		if (upcoming) void this.#link(upcoming).catch(() => {});
	}

	/** Most playback errors are an expired link: get a fresh one once and carry on. */
	#recover() {
		const track = this.current;
		const audio = this.#audio;
		if (!track || !audio || !audio.src) return;
		if (this.#retriedTrack === track.id) {
			this.buffering = false;
			this.playing = false;
			this.error = 'Could not play this song.';
			return;
		}
		this.#retriedTrack = track.id;
		this.#links.delete(track.id);
		void this.#load(this.index, true, audio.currentTime || this.currentTime);
	}

	// ------------------------------------------------------------ lock screen / headphones
	// See media-session.ts: the browser's controls on the web, a native media session in the
	// Android app (which is also what keeps music playing with the screen locked).
	#setupMediaSession() {
		session.setActionHandlers([
			['play', () => void this.#audio?.play()],
			['pause', () => this.#audio?.pause()],
			['previoustrack', () => this.prev()],
			['nexttrack', () => this.next()],
			['seekto', (d) => d.seekTime != null && this.seek(d.seekTime)],
			['seekbackward', (d) => this.seek(this.currentTime - (d.seekOffset ?? 10))],
			['seekforward', (d) => this.seek(this.currentTime + (d.seekOffset ?? 10))]
		]);
	}

	#updateMetadata() {
		const t = this.current;
		if (!t) return;
		session.setMetadata({ title: t.title, artist: t.artist, album: t.album, artUrl: t.artUrl });
	}

	#syncPosition() {
		const audio = this.#audio;
		if (!audio || !Number.isFinite(audio.duration)) return;
		session.setPosition({
			duration: audio.duration,
			playbackRate: audio.playbackRate,
			position: Math.min(audio.currentTime, audio.duration)
		});
	}
}

export const player = new Player();
