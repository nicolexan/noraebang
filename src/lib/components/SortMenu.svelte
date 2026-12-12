<script lang="ts" generics="K extends string">
	// Sort button (a funnel) that opens a short menu of sort orders; the current one is ticked.
	// The button looks pressed while the list isn't in its default order.
	import { fly } from 'svelte/transition';
	import Icon from './Icon.svelte';

	let {
		options,
		value = $bindable()
	}: { options: { key: K; label: string }[]; value: K } = $props();

	let open = $state(false);
	let root = $state<HTMLDivElement>();
	const current = $derived(options.find((o) => o.key === value));
	const isDefault = $derived(value === options[0]?.key);

	function onWindowClick(e: MouseEvent) {
		if (open && root && !root.contains(e.target as Node)) open = false;
	}
	function pick(key: K) {
		value = key;
		open = false;
	}
</script>

<svelte:window onclick={onWindowClick} onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<div class="sort-menu" bind:this={root}>
	<button
		class="icon-btn"
		class:active={!isDefault}
		aria-label="Sort: {current?.label}"
		title="Sort: {current?.label}"
		aria-haspopup="menu"
		aria-expanded={open}
		onclick={() => (open = !open)}
	>
		<Icon name="funnel" size={18} />
	</button>

	{#if open}
		<div class="menu neu" role="menu" aria-label="Sort by" transition:fly={{ y: -6, duration: 140 }}>
			<p class="label">Sort by</p>
			{#each options as o (o.key)}
				<button class="item" role="menuitemradio" aria-checked={o.key === value} onclick={() => pick(o.key)}>
					<span>{o.label}</span>
					{#if o.key === value}<Icon name="check" size={16} />{/if}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.sort-menu {
		position: relative;
		flex: none;
	}
	.icon-btn {
		width: 2.6rem;
		height: 2.6rem;
	}
	.icon-btn.active,
	.icon-btn[aria-expanded='true'] {
		color: var(--accent);
		box-shadow: var(--inset);
	}
	.menu {
		position: absolute;
		z-index: 40;
		top: calc(100% + 0.6rem);
		right: 0;
		min-width: 12.5rem;
		display: grid;
		gap: 0.15rem;
		padding: 0.5rem;
		border-radius: 18px;
	}
	.label {
		padding: 0.3rem 0.7rem 0.4rem;
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 600;
	}
	.item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		width: 100%;
		padding: 0.6rem 0.7rem;
		border: 0;
		border-radius: 12px;
		background: none;
		color: var(--text);
		font: 600 0.9rem var(--font-body);
		text-align: left;
		cursor: pointer;
	}
	.item:hover {
		background: color-mix(in srgb, var(--muted) 12%, transparent);
	}
	.item[aria-checked='true'] {
		color: var(--accent);
	}
</style>
