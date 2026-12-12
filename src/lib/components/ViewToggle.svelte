<script lang="ts" module>
	export type View = 'grid' | 'list';
</script>

<script lang="ts">
	// Grid ⇄ list switch for the Albums and Playlists pages, remembered per page on this device.
	// (Pinned sections always stay as big covers.)
	import { untrack } from 'svelte';
	import Icon from './Icon.svelte';

	let { view = $bindable<View>('grid'), key }: { view?: View; key: string } = $props();

	const storageKey = $derived(`noraebang:view:${key}`);
	// The page's saved choice, read once when it opens.
	untrack(() => {
		try {
			const saved = localStorage.getItem(storageKey);
			if (saved === 'grid' || saved === 'list') view = saved;
		} catch {
			/* not in a browser, or storage blocked */
		}
	});

	function toggle() {
		view = view === 'grid' ? 'list' : 'grid';
		try {
			localStorage.setItem(storageKey, view);
		} catch {
			/* storage blocked */
		}
	}
</script>

<button
	class="icon-btn view-toggle"
	aria-label={view === 'grid' ? 'Show as a list' : 'Show as a grid'}
	title={view === 'grid' ? 'List view' : 'Grid view'}
	onclick={toggle}
>
	<Icon name={view === 'grid' ? 'list' : 'grid'} size={18} />
</button>

<style>
	.view-toggle {
		flex: none;
		width: 2.6rem;
		height: 2.6rem;
	}
</style>
