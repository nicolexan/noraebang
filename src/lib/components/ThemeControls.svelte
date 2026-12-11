<script lang="ts">
	// Header controls: edit mode, accent colour (palette → hue slider) and light/dark mode.
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { DEFAULT_HUE, theme } from '#lib/theme.svelte.ts';
	import { editor, toast } from '#lib/ui.svelte.ts';
	import Icon from './Icon.svelte';

	let open = $state(false);
	let root = $state<HTMLDivElement>();

	onMount(() => theme.start());

	function onWindowClick(e: MouseEvent) {
		if (open && root && !root.contains(e.target as Node)) open = false;
	}
</script>

<svelte:window onclick={onWindowClick} onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<div class="theme" bind:this={root}>
	<button
		class="icon-btn"
		class:on={editor.mode}
		aria-label="Edit mode"
		aria-pressed={editor.mode}
		title={editor.mode ? 'Done editing' : 'Edit songs and albums'}
		onclick={() => {
			editor.toggleMode();
			toast.show(editor.mode ? 'Edit mode: pick a song or album to edit' : 'Edit mode off');
		}}
	>
		<Icon name="edit" size={18} />
	</button>
	<button
		class="icon-btn"
		aria-label="Theme colour"
		title="Theme colour"
		aria-expanded={open}
		onclick={() => (open = !open)}
	>
		<Icon name="palette" size={18} />
	</button>
	<button
		class="icon-btn"
		aria-label={theme.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
		title={theme.mode === 'dark' ? 'Light mode' : 'Dark mode'}
		onclick={() => theme.toggleMode()}
	>
		<Icon name={theme.mode === 'dark' ? 'sun' : 'moon'} size={18} />
	</button>

	{#if open}
		<div class="menu neu" role="dialog" aria-label="Theme colour" transition:fly={{ y: -6, duration: 140 }}>
			<div class="row">
				<h2>Theme Color</h2>
				{#if theme.hue !== DEFAULT_HUE}
					<button class="reset" aria-label="Reset to default" title="Reset to default" onclick={() => theme.resetHue()}>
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
	{/if}
</div>

<style>
	.theme {
		position: relative;
		display: flex;
		gap: 0.6rem;
	}
	.icon-btn.on {
		color: var(--accent);
		box-shadow: var(--inset);
	}
	.icon-btn {
		width: 2.5rem;
		height: 2.5rem;
	}
	.icon-btn[aria-expanded='true'] {
		color: var(--accent);
		box-shadow: var(--inset);
	}
	.menu {
		position: absolute;
		z-index: 50;
		top: calc(100% + 0.8rem);
		right: 0;
		width: min(300px, 100vw - 2rem);
		display: grid;
		gap: 0.9rem;
		padding: 1rem 1.1rem 1.15rem;
		border-radius: 20px;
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
	.reset {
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
	.reset:hover {
		color: var(--accent);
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
