<script lang="ts">
	// Elapsed time · seek slider · time left. Used by the player bar and Now Playing.
	import { formatTime } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';

	// While dragging the slider, show the drag position instead of the live time.
	let scrubbing = $state<number | null>(null);
	const shown = $derived(scrubbing ?? player.currentTime);
	const max = $derived(player.duration || player.current?.durationSec || 0);
	const pct = $derived(max ? Math.min(100, (shown / max) * 100) : 0);
</script>

<div class="seek">
	<span class="time">{formatTime(shown)}</span>
	<input
		class="slider"
		type="range"
		min="0"
		max={max || 1}
		step="any"
		value={shown}
		disabled={!player.current}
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

<style>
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
	@media (max-width: 640px) {
		.time {
			min-width: 2.4rem;
		}
	}
</style>
