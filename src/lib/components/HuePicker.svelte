<script lang="ts">
	// "Theme Color" title, paint bucket, reset and value, and the rainbow hue slider. Used by the header's
	// palette popover (wide screens) and the phone menu.
	import { DEFAULT_HUE, theme } from '#lib/theme.svelte.ts';
	import Icon from './Icon.svelte';
</script>

<div class="hue-picker">
	<div class="row">
		<h2>Theme Color</h2>
		<button
			class="tool"
			aria-label="Colour the background too"
			title={theme.paint ? 'Plain background' : 'Colour the background too'}
			aria-pressed={theme.paint}
			onclick={() => theme.togglePaint()}
		>
			<Icon name="bucket" size={16} />
		</button>
		{#if theme.hue !== DEFAULT_HUE}
			<button class="tool" aria-label="Reset to default" title="Reset to default" onclick={() => theme.resetHue()}>
				<Icon name="reset" size={14} />
			</button>
		{/if}
		<span class="value">{theme.hue}</span>
	</div>
	<input
		class="hue"
		type="range"
		min="0"
		max="360"
		step="5"
		value={theme.hue}
		aria-label="Accent hue"
		oninput={(e) => theme.setHue(e.currentTarget.valueAsNumber)}
	/>
</div>

<style>
	.hue-picker {
		display: grid;
		gap: 0.9rem;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	/* Accent bar before the title, like the portfolio's panel. */
	h2 {
		position: relative;
		flex: 1;
		padding-left: 0.75rem;
		font-family: var(--font-body);
		font-size: 1rem;
		font-weight: 700;
	}
	h2::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.2em;
		bottom: 0.2em;
		width: 4px;
		border-radius: 4px;
		background: var(--accent);
	}
	.tool {
		display: grid;
		place-items: center;
		width: 1.8rem;
		height: 1.8rem;
		padding: 0;
		border: 0;
		border-radius: 8px;
		background: var(--surface);
		box-shadow: var(--raise-sm);
		color: var(--muted);
		cursor: pointer;
	}
	.tool:hover {
		color: var(--accent);
	}
	.tool[aria-pressed='true'] {
		color: var(--accent);
		box-shadow: var(--inset);
	}
	.value {
		min-width: 2.6rem;
		padding: 0.15rem 0.5rem;
		border-radius: 8px;
		box-shadow: var(--inset);
		color: var(--accent);
		font-size: 0.85rem;
		font-weight: 700;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	/* Rainbow hue slider: each stop is the accent at that hue. */
	.hue {
		width: 100%;
		height: 1.5rem;
		margin: 0;
		appearance: none;
		border-radius: 8px;
		background: linear-gradient(
			to right,
			oklch(0.75 0.12 0),
			oklch(0.75 0.12 60),
			oklch(0.75 0.12 120),
			oklch(0.75 0.12 180),
			oklch(0.75 0.12 240),
			oklch(0.75 0.12 300),
			oklch(0.75 0.12 360)
		);
		cursor: pointer;
	}
	.hue::-webkit-slider-thumb {
		appearance: none;
		width: 0.55rem;
		height: 1.05rem;
		border-radius: 3px;
		background: rgba(255, 255, 255, 0.8);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
	}
	.hue::-moz-range-thumb {
		width: 0.55rem;
		height: 1.05rem;
		border: 0;
		border-radius: 3px;
		background: rgba(255, 255, 255, 0.8);
	}
</style>
