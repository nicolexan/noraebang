<script lang="ts">
	// Full-screen Now Playing: a turntable whose record (with the album art as its label) spins
	// while music plays, and whose tonearm swings onto the record.
	import { fade } from 'svelte/transition';
	import { player } from '#lib/player.svelte.ts';
	import { describeSource } from '#lib/sources.ts';
	import { views } from '#lib/ui.svelte.ts';
	import Icon from './Icon.svelte';
	import Seek from './Seek.svelte';
	import Transport from './Transport.svelte';
	import Volume from './Volume.svelte';

	const t = $derived(player.current);
	const from = $derived(describeSource(player.source));
	// The arm drops onto the record while playing (or about to), and lifts when paused.
	const armDown = $derived(player.playing || player.buffering);

	let artFailed = $state(false);
	$effect(() => {
		void t?.artUrl;
		artFailed = false;
	});

	// Nothing left to show (e.g. the queue was cleared): close.
	$effect(() => {
		if (views.nowPlaying && !t) views.nowPlaying = false;
	});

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
					<div class="record" class:spinning={player.playing}>
						<div class="label">
							{#if t.artUrl && !artFailed}
								<img src={t.artUrl} alt="" onerror={() => (artFailed = true)} />
							{:else}
								<span class="blank"><Icon name="music" size={40} /></span>
							{/if}
						</div>
					</div>
					<div class="sheen"></div>
					<div class="spindle"></div>
				</div>

				<div class="arm-base"></div>
				<div class="arm" class:down={armDown}>
					<span class="weight"></span>
					<span class="rod"></span>
					<span class="head"></span>
				</div>
				<div class="arm-cap"></div>

				<span class="led" class:on={player.playing}></span>
				<span class="speed">33⅓</span>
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
		border-radius: 50%;
		background:
			radial-gradient(circle, transparent 0 31%, #0b0b0c 31% 33%, transparent 33%),
			repeating-radial-gradient(circle, #151517 0 0.35cqw, #0d0d0e 0.35cqw 0.7cqw),
			#0d0d0e;
		box-shadow: inset 0 0 0 0.6cqw #000;
		animation: spin 1.8s linear infinite; /* 33⅓ rpm */
		animation-play-state: paused;
	}
	.record.spinning {
		animation-play-state: running;
	}
	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}
	/* The album art is the record's centre label, so it turns with it. */
	.label {
		position: absolute;
		inset: 31%;
		border-radius: 50%;
		overflow: hidden;
		background: var(--accent);
		box-shadow: 0 0 0 0.4cqw rgba(0, 0, 0, 0.6);
	}
	.label img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.blank {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		color: #fff;
	}
	/* Light catching the grooves: stays still while the record turns underneath. */
	.sheen {
		position: absolute;
		inset: 2.5cqw;
		border-radius: 50%;
		pointer-events: none;
		background: conic-gradient(
			from 20deg,
			transparent 0deg,
			rgba(255, 255, 255, 0.09) 25deg,
			transparent 55deg,
			transparent 180deg,
			rgba(255, 255, 255, 0.07) 210deg,
			transparent 240deg
		);
		mask-image: radial-gradient(circle, transparent 0 31%, #000 33%);
	}
	.spindle {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 2.6cqw;
		aspect-ratio: 1;
		translate: -50% -50%;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #d9d9dc, #6c6c70 60%, #2c2c2f);
		box-shadow: 0 0.3cqw 0.6cqw rgba(0, 0, 0, 0.6);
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
		left: 5.5cqw;
		bottom: 5cqw;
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
	.speed {
		position: absolute;
		right: 5cqw;
		bottom: 4cqw;
		font-size: 2.6cqw;
		font-weight: 700;
		letter-spacing: 0.05em;
		color: var(--muted);
	}

	/* Narrower screens: turntable on top, details underneath. */
	@media (max-width: 900px) {
		.stage {
			grid-template-columns: minmax(0, 30rem);
			justify-items: center;
			align-content: start;
			gap: 2rem;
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
	/* Phones use the hardware volume buttons. */
	@media (max-width: 640px) {
		.volume-row {
			display: none;
		}
	}
</style>
