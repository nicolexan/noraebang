<script lang="ts">
	// A single horizontal line of items (e.g. genre chips) with no visible scrollbar.
	// Arrow buttons appear only on the side(s) where there's more to see; touch/trackpad scrolling still works.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let { children, label }: { children: Snippet; label: string } = $props();

	let row = $state<HTMLDivElement>();
	let canLeft = $state(false);
	let canRight = $state(false);

	function update() {
		if (!row) return;
		canLeft = row.scrollLeft > 2;
		canRight = row.scrollLeft + row.clientWidth < row.scrollWidth - 2;
	}

	function page(dir: -1 | 1) {
		row?.scrollBy({ left: dir * row.clientWidth * 0.7, behavior: 'smooth' });
	}

	// Re-check when the row resizes or its contents change (genres load after the library).
	$effect(() => {
		if (!row) return;
		const ro = new ResizeObserver(update);
		ro.observe(row);
		const mo = new MutationObserver(update);
		mo.observe(row, { childList: true, subtree: true });
		update();
		return () => {
			ro.disconnect();
			mo.disconnect();
		};
	});
</script>

<div class="wrap" class:fade-left={canLeft} class:fade-right={canRight}>
	<div class="row" role="group" aria-label={label} bind:this={row} onscroll={update}>
		{@render children()}
	</div>
	{#if canLeft}
		<button class="arrow left" tabindex="-1" aria-label="Scroll left" onclick={() => page(-1)}>
			<Icon name="chevron-left" size={16} />
		</button>
	{/if}
	{#if canRight}
		<button class="arrow right" tabindex="-1" aria-label="Scroll right" onclick={() => page(1)}>
			<Icon name="chevron-right" size={16} />
		</button>
	{/if}
</div>

<style>
	.wrap {
		position: relative;
		min-width: 0;
		--fl: 0px;
		--fr: 0px;
	}
	.wrap.fade-left {
		--fl: 3rem;
	}
	.wrap.fade-right {
		--fr: 3rem;
	}
	.row {
		display: flex;
		gap: 0.6rem;
		overflow-x: auto;
		/* Room for the neumorphic shadows, which would otherwise be clipped. */
		padding: 0.5rem 0.5rem 0.75rem;
		margin: -0.5rem -0.5rem -0.75rem;
		scrollbar-width: none;
		mask-image: linear-gradient(
			to right,
			transparent,
			#000 var(--fl),
			#000 calc(100% - var(--fr)),
			transparent
		);
	}
	.row::-webkit-scrollbar {
		display: none;
	}
	.row > :global(*) {
		flex: none;
	}
	.arrow {
		position: absolute;
		top: 50%;
		translate: 0 -50%;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		padding: 0;
		border: none;
		border-radius: 50%;
		background: var(--surface);
		color: var(--text);
		box-shadow: var(--raise-sm);
	}
	.arrow:hover {
		color: var(--accent);
	}
	.arrow.left {
		left: -0.25rem;
	}
	.arrow.right {
		right: -0.25rem;
	}
</style>
