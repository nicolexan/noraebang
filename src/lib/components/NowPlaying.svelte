<script lang="ts">
	// Full-screen Now Playing: a turntable whose record (with the album art as its label) spins
	// while music plays, and whose tonearm swings onto the record.
	// A phone held sideways gets a "display" layout instead: the sleeve with the record sliding
	// out from behind it, sized to the screen (no scrolling). Tap it to play/pause; swipe left for the
	// next song, right for the previous one.
	import { fade } from 'svelte/transition';
	import { player } from '#lib/player.svelte.ts';
	import { describeSource } from '#lib/sources.ts';
	import { views } from '#lib/ui.svelte.ts';
	import Icon from './Icon.svelte';
	import Seek from './Seek.svelte';
	import Transport from './Transport.svelte';
	import Vinyl from './Vinyl.svelte';
	import Volume from './Volume.svelte';

	const t = $derived(player.current);
	const from = $derived(describeSource(player.source));
	// The arm drops onto the record while playing (or about to), and lifts when paused.
	const armDown = $derived(player.playing || player.buffering);

	// Nothing left to show (e.g. the queue was cleared): close.
	$effect(() => {
		if (views.nowPlaying && !t) views.nowPlaying = false;
	});

	// ---- swipe on the sideways display
	const SWIPE_PX = 60; // how far a finger has to travel to count as a swipe
	let swipe = $state<{ id: number; x: number; y: number; dx: number } | null>(null);
	let swiped = false; // the click that follows a swipe shouldn't also play/pause

	function swipeStart(e: PointerEvent) {
		swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0 };
		swiped = false;
	}
	function swipeMove(e: PointerEvent) {
		if (swipe?.id !== e.pointerId) return;
		swipe.dx = e.clientX - swipe.x;
	}
	function swipeEnd(e: PointerEvent) {
		if (swipe?.id !== e.pointerId) return;
		const dx = e.clientX - swipe.x;
		const dy = e.clientY - swipe.y;
		swipe = null;
		if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
		swiped = true;
		if (dx < 0) {
			if (player.hasNext) player.next();
		} else {
			player.prev();
		}
	}
	function tapRecord() {
		if (swiped) {
			swiped = false;
			return;
		}
		player.toggle();
	}

	function onKey(e: KeyboardEvent) {
		if (!views.nowPlaying) return;
		if (e.key === 'Escape') {
			if (views.queue) views.queue = false;
			else views.nowPlaying = false;
		}
	}
</script>

<svelte:window onkeydown={onKey} />

{#if views.nowPlaying && t}
	<div class="screen" role="dialog" aria-modal="true" aria-label="Now Playing" transition:fade={{ duration: 180 }}>
		<header>
			<button class="icon-btn" aria-label="Close Now Playing" title="Close" onclick={() => (views.nowPlaying = false)}>
				<Icon name="chevron-down" size={22} />
			</button>
			<p class="from">
				<span>Playing from</span>
				{#if from}
					<a href={from.href} onclick={() => (views.nowPlaying = false)}>{from.label}</a>
				{:else}
					<strong>your queue</strong>
				{/if}
			</p>
			<button
				class="icon-btn"
				aria-label="Queue"
				title="Queue"
				aria-pressed={views.queue}
				onclick={() => (views.queue = !views.queue)}
			>
				<Icon name="queue" size={20} />
			</button>
		</header>

		<div class="stage">
			<div class="deck" aria-hidden="true">
				<div class="platter">
					<div class="record"><Vinyl art={t.artUrl} spinning={player.playing} spindle={false} /></div>
				</div>

				<div class="arm-base"></div>
				<div class="arm" class:down={armDown}>
					<span class="weight"></span>
					<span class="rod"></span>
					<span class="head"></span>
				</div>
				<div class="arm-cap"></div>

				<span class="led" class:on={player.playing}></span>
			</div>

			<div class="info">
				<div class="text">
					<h2>{t.title}</h2>
					<p class="artist">{player.error ?? t.artist}</p>
					{#if t.album}<p class="album">{t.album}</p>{/if}
				</div>
				<Seek />
				<Transport big />
				<div class="volume-row"><Volume /></div>
			</div>
		</div>

		<div class="display">
			<button
				class="set"
				class:dragging={swipe}
				aria-label={player.playing ? 'Pause' : 'Play'}
				title="Tap to play or pause · swipe for next or previous"
				style:--drag="{swipe ? Math.max(-80, Math.min(80, swipe.dx * 0.35)) : 0}px"
				onclick={tapRecord}
				onpointerdown={swipeStart}
				onpointermove={swipeMove}
				onpointerup={swipeEnd}
				onpointercancel={() => (swipe = null)}
			>
				<span class="disc"><Vinyl art={t.artUrl} spinning={player.playing} spindle={false} /></span>
				<span class="sleeve">
					{#if t.artUrl}
						<img src={t.artUrl} alt="" />
					{:else}
						<Icon name="disc" size={56} />
					{/if}
				</span>
				<span class="d-arm" class:down={armDown}>
					<span class="d-rod"></span>
					<span class="d-head"></span>
				</span>
				<span class="d-pivot"></span>
			</button>
			<p class="caption"><strong>{t.title}</strong> · {player.error ?? t.artist}</p>
		</div>
	</div>
{/if}

<style>
	.screen {
		position: fixed;
		inset: 0;
		z-index: 30;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		background: var(--bg);
		overflow-y: auto;
	}
	header {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 1rem;
		padding: max(1rem, env(safe-area-inset-top)) 1.25rem 0.5rem;
	}
	header .icon-btn {
		width: 2.75rem;
		height: 2.75rem;
	}
	header [aria-pressed='true'] {
		color: var(--accent);
	}
	.from {
		display: grid;
		justify-items: center;
		text-align: center;
		font-size: 0.8rem;
		color: var(--muted);
		min-width: 0;
	}
	.from a,
	.from strong {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text);
		font-size: 0.95rem;
		font-weight: 600;
		text-decoration: none;
	}
	.from a:hover {
		color: var(--accent);
	}

	.stage {
		display: grid;
		grid-template-columns: auto minmax(0, 26rem);
		justify-content: center;
		align-items: center;
		gap: clamp(2rem, 6vw, 5rem);
		padding: 1rem 1.5rem 2.5rem;
	}
	.info {
		display: grid;
		gap: 1.4rem;
	}
	.text {
		min-width: 0;
	}
	h2 {
		font-size: clamp(1.8rem, 3.5vw, 2.6rem);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.artist {
		margin-top: 0.35rem;
		font-size: 1.1rem;
		font-weight: 600;
	}
	.album {
		color: var(--muted);
		margin-top: 0.15rem;
	}
	.volume-row {
		display: flex;
		justify-content: center;
	}
	.volume-row :global(.volume) {
		width: 14rem;
	}

	/* ---------------------------------------------------------------- the turntable
	   Everything is sized in cqw (percent of the deck's width) so it scales as one piece. */
	.deck {
		--size: min(78vw, 62vh, 520px);
		position: relative;
		container-type: inline-size;
		width: var(--size);
		aspect-ratio: 1 / 0.92;
		border-radius: 6cqw;
		background:
			radial-gradient(120% 90% at 20% 10%, rgba(255, 255, 255, 0.05), transparent 60%),
			var(--surface);
		box-shadow: var(--raise);
	}
	.platter {
		position: absolute;
		left: 5cqw;
		top: 6cqw;
		width: 80cqw;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #121214;
		box-shadow:
			0 0 0 1.2cqw #1d1d20,
			inset 0 0 3cqw rgba(0, 0, 0, 0.8),
			0 2cqw 5cqw rgba(0, 0, 0, 0.35);
	}
	.record {
		position: absolute;
		inset: 2.5cqw;
	}

	/* Tonearm: pivots at the top right; resting beside the record, swung onto it while playing. */
	.arm-base {
		position: absolute;
		left: 87cqw;
		top: 13cqw;
		width: 13cqw;
		aspect-ratio: 1;
		translate: -50% -50%;
		border-radius: 50%;
		background: radial-gradient(circle at 40% 35%, #3a3a3e, #1b1b1e 70%);
		box-shadow:
			0 0 0 0.8cqw rgba(0, 0, 0, 0.25),
			0 1cqw 2.5cqw rgba(0, 0, 0, 0.45);
	}
	.arm {
		position: absolute;
		left: 87cqw;
		top: 13cqw;
		width: 2cqw;
		height: 63cqw;
		translate: -50% 0;
		transform-origin: 50% 0;
		rotate: 2deg;
		transition: rotate 1.1s cubic-bezier(0.45, 0, 0.25, 1);
		filter: drop-shadow(0.8cqw 1.4cqw 1.2cqw rgba(0, 0, 0, 0.5));
	}
	.arm.down {
		rotate: 24deg;
	}
	.rod {
		position: absolute;
		inset: 0 0 6cqw 0;
		border-radius: 1cqw;
		background: linear-gradient(90deg, #5d5d62, #c9c9cd 45%, #6d6d72);
	}
	.weight {
		position: absolute;
		left: 50%;
		top: -9cqw;
		width: 5cqw;
		height: 7cqw;
		translate: -50% 0;
		border-radius: 1.2cqw;
		background: linear-gradient(90deg, #232326, #4a4a4f 50%, #232326);
	}
	.head {
		position: absolute;
		left: 50%;
		bottom: 0;
		width: 4.4cqw;
		height: 8cqw;
		translate: -50% 0;
		rotate: 18deg;
		border-radius: 0.8cqw;
		background: linear-gradient(90deg, #6a6a6f, #b6b6ba 50%, #6a6a6f);
		box-shadow: inset 0 -2cqw 0 #2a2a2d;
	}
	.arm-cap {
		position: absolute;
		left: 87cqw;
		top: 13cqw;
		width: 6cqw;
		aspect-ratio: 1;
		translate: -50% -50%;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #5a5a5f, #1c1c1f 75%);
	}

	.led {
		position: absolute;
		left: 9cqw;
		bottom: 9cqw;
		width: 1.8cqw;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #3a3a3e;
		transition:
			background 0.3s,
			box-shadow 0.3s;
	}
	.led.on {
		background: var(--accent);
		box-shadow: 0 0 1.5cqw var(--accent);
	}

	/* Narrower screens: turntable on top, details underneath. */
	@media (max-width: 900px) {
		.stage {
			grid-template-columns: minmax(0, 30rem);
			justify-items: center;
			align-content: center; /* the player sits in the middle of the screen */
			gap: 2rem;
			padding-block: 1rem 2rem;
		}
		.deck {
			--size: min(88vw, 46vh, 460px);
		}
		.info {
			width: 100%;
		}
		.text {
			text-align: center;
		}
	}
	/* ---------------------------------------------------------------- sideways phone
	   The sleeve on the left, just overlapping the record beside it, with the tonearm on it,
	   all sized from the screen height (--s) so it fits without scrolling. */
	.display {
		display: none;
	}
	@media (orientation: landscape) and (max-height: 560px) {
		.screen {
			grid-template-rows: minmax(0, 1fr);
			overflow: hidden;
		}
		header {
			position: absolute;
			inset: 0 0 auto;
			z-index: 2;
			padding: max(0.75rem, env(safe-area-inset-top)) 1rem 0;
		}
		.from {
			visibility: hidden;
		}
		.stage {
			display: none;
		}
		.display {
			--s: min(66dvh, 38vw);
			position: relative;
			display: grid;
			place-items: center; /* the record player itself is centred; the caption hangs below */
			height: 100dvh;
		}
		.set {
			position: relative;
			width: calc(var(--s) * 2);
			height: var(--s);
			padding: 0;
			border: 0;
			background: none;
			cursor: pointer;
			-webkit-tap-highlight-color: transparent;
			touch-action: none; /* the finger drives the swipe, not page panning */
			/* Follows the finger a little while swiping, then springs back. */
			translate: var(--drag, 0px) 0;
			transition: translate 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2);
		}
		.set.dragging {
			transition: none;
		}
		.sleeve {
			position: absolute;
			z-index: 2; /* just in front of the record */
			left: 0;
			top: 0;
			display: grid;
			place-items: center;
			width: var(--s);
			height: var(--s);
			border-radius: calc(var(--s) * 0.03);
			overflow: hidden;
			background: var(--surface);
			color: var(--muted);
			box-shadow:
				0 calc(var(--s) * 0.04) calc(var(--s) * 0.1) rgba(0, 0, 0, 0.35),
				var(--raise-sm);
		}
		.sleeve img {
			width: 100%;
			height: 100%;
			object-fit: cover;
		}
		/* The record (0.94 of the cover's size) sits so the cover hides about 15% of it. */
		.disc {
			position: absolute;
			z-index: 1;
			left: calc(var(--s) * 0.86);
			top: calc(var(--s) * 0.03);
			width: calc(var(--s) * 0.94);
			aspect-ratio: 1;
			border-radius: 50%;
			box-shadow: 0 calc(var(--s) * 0.03) calc(var(--s) * 0.08) rgba(0, 0, 0, 0.45);
		}
		/* Tonearm: pivots just past the record's top right, swings onto it while playing. */
		.d-pivot {
			position: absolute;
			z-index: 4;
			left: calc(var(--s) * 1.9);
			top: calc(var(--s) * 0.1);
			width: calc(var(--s) * 0.09);
			aspect-ratio: 1;
			translate: -50% -50%;
			border-radius: 50%;
			background: radial-gradient(circle at 38% 35%, #5a5a5f, #1c1c1f 75%);
			box-shadow: 0 calc(var(--s) * 0.01) calc(var(--s) * 0.03) rgba(0, 0, 0, 0.5);
		}
		.d-arm {
			position: absolute;
			z-index: 3;
			left: calc(var(--s) * 1.9);
			top: calc(var(--s) * 0.1);
			width: calc(var(--s) * 0.018);
			height: calc(var(--s) * 0.66);
			translate: -50% 0;
			transform-origin: 50% 0;
			rotate: 4deg;
			transition: rotate 1.1s cubic-bezier(0.45, 0, 0.25, 1);
			filter: drop-shadow(calc(var(--s) * 0.008) calc(var(--s) * 0.014) calc(var(--s) * 0.01) rgba(0, 0, 0, 0.5));
		}
		.d-arm.down {
			rotate: 27deg;
		}
		.d-rod {
			position: absolute;
			inset: 0 0 calc(var(--s) * 0.05) 0;
			border-radius: calc(var(--s) * 0.01);
			background: linear-gradient(90deg, #5d5d62, #c9c9cd 45%, #6d6d72);
		}
		.d-head {
			position: absolute;
			left: 50%;
			bottom: 0;
			width: calc(var(--s) * 0.04);
			height: calc(var(--s) * 0.075);
			translate: -50% 0;
			rotate: 18deg;
			border-radius: calc(var(--s) * 0.008);
			background: linear-gradient(90deg, #6a6a6f, #b6b6ba 50%, #6a6a6f);
			box-shadow: inset 0 calc(var(--s) * -0.02) 0 #2a2a2d;
		}
		.caption {
			position: absolute;
			left: 50%;
			top: calc(50% + var(--s) / 2 + 1.6rem);
			translate: -50% 0;
			max-width: min(calc(var(--s) * 2), 90vw);
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			color: var(--muted);
			font-size: 0.9rem;
		}
		.caption strong {
			color: var(--text);
		}
	}

	/* Phones use the hardware volume buttons. */
	@media (max-width: 640px) {
		.volume-row {
			display: none;
		}
	}
</style>
