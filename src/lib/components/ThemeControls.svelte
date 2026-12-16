<script lang="ts">
	// Header controls: edit mode, accent colour (palette → hue slider) and light/dark mode.
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { theme } from '#lib/theme.svelte.ts';
	import { editor, toast } from '#lib/ui.svelte.ts';
	import FontPicker from './FontPicker.svelte';
	import HuePicker from './HuePicker.svelte';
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
			toast.show(editor.mode ? 'Edit Mode On' : 'Edit Mode Off');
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
			<HuePicker />
			<FontPicker />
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
</style>
