<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<main class="wrap">
	<div class="panel neu">
		<img class="only-light" src="/img/dog-black.webp" alt="" width="640" height="537" />
		<img class="only-dark" src="/img/dog-white.webp" alt="" width="640" height="573" />
		<h1>{title}</h1>
		{@render children()}
	</div>
</main>

<style>
	.wrap {
		min-height: 100dvh;
		display: grid;
		place-items: center;
		padding: 1rem;
	}
	.panel {
		width: min(460px, 100%);
		padding: clamp(2rem, 6vw, 3rem);
		text-align: center;
		display: grid;
		justify-items: center;
		gap: 1rem;
	}
	img {
		width: 120px;
	}
	h1 {
		font-size: 2rem;
	}
	.panel :global(p) {
		color: var(--muted);
	}
	.panel :global(.btn) {
		margin-top: 0.5rem;
	}
</style>
