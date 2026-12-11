<script lang="ts">
	// Speaker button (mute/unmute) + volume slider. Remembered per device.
	import { player } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';

	const level = $derived(player.muted ? 0 : player.volume);
	const icon = $derived(level === 0 ? 'mute' : level < 0.5 ? 'volume-low' : 'volume');
</script>

<div class="volume">
	<button
		class="icon-btn"
		aria-label={player.muted ? 'Unmute' : 'Mute'}
		title={player.muted ? 'Unmute' : 'Mute'}
		onclick={() => player.toggleMute()}
	>
		<Icon name={icon} size={18} />
	</button>
	<input
		class="slider"
		type="range"
		min="0"
		max="1"
		step="0.01"
		value={level}
		style:--pct="{level * 100}%"
		aria-label="Volume"
		aria-valuetext="{Math.round(level * 100)}%"
		oninput={(e) => player.setVolume(e.currentTarget.valueAsNumber)}
	/>
</div>

<style>
	.volume {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: 9.5rem;
	}
	.icon-btn {
		flex: none;
		width: 2.1rem;
		height: 2.1rem;
		color: var(--muted);
	}
	.icon-btn:hover {
		color: var(--accent);
	}
</style>
