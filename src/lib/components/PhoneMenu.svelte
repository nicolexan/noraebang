<script lang="ts">
	// Phones: one button in the top corner opens the customization tools that sit in the header
	// on wide screens: edit mode, dark mode, the accent colour, and signing out.
	import { fly } from 'svelte/transition';
	import { logout } from '#lib/auth.ts';
	import { theme } from '#lib/theme.svelte.ts';
	import { editor, toast } from '#lib/ui.svelte.ts';
	import FontPicker from './FontPicker.svelte';
	import HuePicker from './HuePicker.svelte';
	import Icon from './Icon.svelte';

	let open = $state(false);
	let root = $state<HTMLDivElement>();

	function onWindowClick(e: MouseEvent) {
		if (open && root && !root.contains(e.target as Node)) open = false;
	}

	function toggleEdit() {
		editor.toggleMode();
		toast.show(editor.mode ? 'Edit Mode On' : 'Edit Mode Off');
		open = false; // out of the way, so a song or album can be picked
	}
</script>

<svelte:window onclick={onWindowClick} onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<div class="phone-menu" bind:this={root}>
	<button
		class="icon-btn"
		class:on={editor.mode}
		aria-label="Customize"
		title="Customize"
		aria-expanded={open}
		onclick={() => (open = !open)}
	>
		<Icon name="sliders" size={20} />
	</button>

	{#if open}
		<div class="menu neu" role="dialog" aria-label="Customize" transition:fly={{ y: -6, duration: 140 }}>
			<button class="item" role="switch" aria-checked={editor.mode} onclick={toggleEdit}>
				<Icon name="edit" size={18} />
				<span>Edit mode</span>
				<span class="switch" aria-hidden="true"></span>
			</button>
			<button
				class="item"
				role="switch"
				aria-checked={theme.mode === 'dark'}
				onclick={() => theme.toggleMode()}
			>
				<Icon name="moon" size={18} />
				<span>Dark mode</span>
				<span class="switch" aria-hidden="true"></span>
			</button>
			<div class="hue"><HuePicker /><FontPicker /></div>
			<button class="item out" onclick={logout}>
				<Icon name="logout" size={18} />
				<span>Sign out</span>
			</button>
		</div>
	{/if}
</div>

<style>
	.phone-menu {
		position: relative;
	}
	.icon-btn {
		width: 2.6rem;
		height: 2.6rem;
	}
	.icon-btn[aria-expanded='true'],
	.icon-btn.on {
		color: var(--accent);
		box-shadow: var(--inset);
	}
	.menu {
		position: absolute;
		z-index: 50;
		top: calc(100% + 0.7rem);
		right: 0;
		width: min(300px, 100vw - 2rem);
		display: grid;
		gap: 0.35rem;
		padding: 0.6rem;
		border-radius: 20px;
	}
	.item {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		width: 100%;
		padding: 0.75rem 0.7rem;
		border: 0;
		border-radius: 14px;
		background: none;
		color: var(--text);
		font: 600 0.95rem var(--font-body);
		text-align: left;
		cursor: pointer;
	}
	.item span:not(.switch) {
		flex: 1;
	}
	.item:active {
		box-shadow: var(--inset);
	}
	.item :global(svg) {
		color: var(--muted);
	}
	/* On/off switch, neumorphic: a sunken track with a raised knob. */
	.switch {
		position: relative;
		flex: none;
		width: 2.6rem;
		height: 1.45rem;
		border-radius: 999px;
		box-shadow: var(--inset);
		transition: background 0.2s ease;
	}
	.switch::after {
		content: '';
		position: absolute;
		top: 0.2rem;
		left: 0.2rem;
		width: 1.05rem;
		height: 1.05rem;
		border-radius: 50%;
		background: var(--surface);
		box-shadow: var(--raise-sm);
		transition: translate 0.2s ease;
	}
	[aria-checked='true'] .switch {
		background: color-mix(in srgb, var(--accent) 55%, transparent);
	}
	[aria-checked='true'] .switch::after {
		translate: 1.15rem 0;
	}
	[aria-checked='true'] :global(svg) {
		color: var(--accent);
	}
	.hue {
		padding: 0.6rem 0.7rem 0.75rem;
		margin-block: 0.2rem;
		border-radius: 14px;
		box-shadow: var(--inset);
	}
	.out {
		color: var(--muted);
	}
</style>
