<script lang="ts">
	// The pill-shaped search box used in page toolbars (Library, Albums).
	import Icon from './Icon.svelte';

	let { value = $bindable(''), placeholder = 'Search' }: { value?: string; placeholder?: string } =
		$props();
</script>

<label class="search">
	<Icon name="search" size={18} />
	<input type="search" {placeholder} aria-label={placeholder} bind:value />
</label>

<style>
	.search {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: 260px;
		max-width: 100%;
		padding: 0.55rem 1.1rem;
		border-radius: 999px;
		box-shadow: var(--inset);
		color: var(--muted);
	}
	.search input {
		flex: 1;
		min-width: 0;
		padding: 0;
		font-size: 0.9rem;
		box-shadow: none;
		background: none;
		outline: none;
	}
	.search:focus-within {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
</style>
