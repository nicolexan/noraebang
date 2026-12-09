<script lang="ts">
	import { library } from '#lib/library.svelte.ts';
	import Icon from './Icon.svelte';

	let { src, size = 48, round = false }: { src?: string; size?: number; round?: boolean } = $props();

	let failed = $state(false);
	$effect(() => {
		void src; // a new link (e.g. after a refresh) gets a fresh attempt
		failed = false;
	});
</script>

<span class="cover" class:round style:--size="{size}px">
	{#if src && !failed}
		<img
			{src}
			alt=""
			width={size}
			height={size}
			loading="lazy"
			decoding="async"
			onerror={() => {
				failed = true;
				library.artFailed();
			}}
		/>
	{:else}
		<Icon name="music" size={Math.round(size * 0.42)} />
	{/if}
</span>

<style>
	.cover {
		flex: none;
		display: grid;
		place-items: center;
		width: var(--size);
		height: var(--size);
		border-radius: 12px;
		overflow: hidden;
		color: var(--muted);
		box-shadow: var(--inset);
	}
	.round {
		border-radius: 50%;
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
