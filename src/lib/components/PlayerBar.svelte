<script lang="ts">
	import { formatTime } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';

	// While dragging the slider, show the drag position instead of the live time.
	let scrubbing = $state<number | null>(null);
	const shown = $derived(scrubbing ?? player.currentTime);
	const max = $derived(player.duration || player.current?.durationSec || 0);
	const pct = $derived(max ? Math.min(100, (shown / max) * 100) : 0);

	const t = $derived(player.current);
	const idle = $derived(t === null);
	// When idle, play/shuffle start whatever list is on screen (library view or playlist).
	const canStart = $derived(player.context.tracks.length > 0);
</script>

<section class="bar neu" class:idle aria-label="Player">
	<div class="now">
		<Cover src={t?.artUrl} size={52} />
		<div class="meta">
			<p class="title">{t?.title ?? 'Nothing playing'}</p>
			{#if t}
				<p class="artist">{player.error ?? t.artist}</p>
			{/if}
		</div>
	</div>

	<div class="center">
		<div class="controls">
			<button
				class="icon-btn small"
				aria-label="Shuffle"
				title={idle ? 'Shuffle play' : player.shuffle ? 'Shuffle on' : 'Shuffle off'}
				aria-pressed={!idle && player.shuffle}
				disabled={idle && !canStart}
				onclick={() => (idle ? player.playContext(true) : player.toggleShuffle())}
			>
				<Icon name="shuffle" size={16} />
			</button>
			<button class="icon-btn prev" aria-label="Previous" disabled={idle} onclick={() => player.prev()}>
				<Icon name="prev" size={18} />
			</button>
			<button
				class="icon-btn play"
				class:busy={player.buffering}
				aria-label={player.playing ? 'Pause' : 'Play'}
				disabled={idle && !canStart}
				onclick={() => (idle ? player.playContext(false) : player.toggle())}
			>
				<Icon name={player.playing ? 'pause' : 'play'} />
			</button>
			<button
				class="icon-btn"
				aria-label="Next"
				disabled={!player.hasNext}
				onclick={() => player.next()}
			>
				<Icon name="next" size={18} />
			</button>
		</div>

		<div class="seek">
			<span class="time">{formatTime(shown)}</span>
			<input
				type="range"
				min="0"
				max={max || 1}
				step="1"
				value={shown}
				disabled={idle}
				style:--pct="{pct}%"
				aria-label="Seek"
				aria-valuetext="{formatTime(shown)} of {formatTime(max)}"
				oninput={(e) => (scrubbing = e.currentTarget.valueAsNumber)}
				onchange={(e) => {
					player.seek(e.currentTarget.valueAsNumber);
					scrubbing = null;
				}}
			/>
			<span class="time">-{formatTime(Math.max(0, max - shown))}</span>
		</div>
	</div>
</section>

<style>
	.bar {
		position: fixed;
		left: 50%;
		bottom: max(1rem, env(safe-area-inset-bottom));
		translate: -50% 0;
		width: min(1080px, 100% - 2rem);
		z-index: 10;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		align-items: center;
		gap: 1.5rem;
		padding: 0.9rem 1.4rem;
		border-radius: 24px;
	}
	.now {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		min-width: 0;
	}
	.meta {
		min-width: 0;
	}
	.title,
	.artist {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.title {
		font-weight: 600;
	}
	.artist {
		color: var(--muted);
		font-size: 0.9rem;
	}
	.center {
		display: grid;
		gap: 0.35rem;
	}
	.controls {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 1rem;
	}
	.controls .icon-btn {
		width: 2.5rem;
		height: 2.5rem;
	}
	.controls .play {
		width: 3.1rem;
		height: 3.1rem;
	}
	.controls .small {
		width: 2.1rem;
		height: 2.1rem;
		color: var(--muted);
	}
	.controls [aria-pressed='true'] {
		color: var(--accent);
	}
	.icon-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}
	input[type='range']:disabled {
		cursor: default;
		opacity: 0.4;
	}
	.idle .title {
		color: var(--muted);
	}
	.busy {
		animation: pulse 1.2s ease-in-out infinite;
	}
	@keyframes pulse {
		50% {
			opacity: 0.55;
		}
	}
	.seek {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.time {
		font-size: 0.75rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
		min-width: 2.75rem;
		text-align: center;
	}

	/* Neumorphic slider: inset track, filled portion, raised thumb. */
	input[type='range'] {
		flex: 1;
		height: 10px;
		margin: 0;
		appearance: none;
		border-radius: 999px;
		box-shadow: var(--inset);
		background: linear-gradient(var(--text), var(--text)) 0 / var(--pct) 100% no-repeat;
		background-origin: content-box;
		opacity: 0.85;
		cursor: pointer;
	}
	input[type='range']::-webkit-slider-thumb {
		appearance: none;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--surface);
		box-shadow: var(--raise-sm);
		border: 3px solid var(--text);
	}
	input[type='range']::-moz-range-thumb {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--surface);
		border: 3px solid var(--text);
	}

	/* Phones: compact two-row bar. */
	@media (max-width: 640px) {
		.bar {
			grid-template-columns: 1fr;
			gap: 0.6rem;
			padding: 0.75rem 1rem;
		}
		.now {
			padding-right: 9rem; /* room for the controls overlaid on the right */
		}
		.controls {
			position: absolute;
			top: 0.75rem;
			right: 1rem;
			gap: 0.5rem;
		}
		/* Previous stays on the lock screen / headphones; the bar keeps shuffle, play, next. */
		.controls .prev {
			display: none;
		}
		.time {
			min-width: 2.4rem;
		}
	}
</style>
