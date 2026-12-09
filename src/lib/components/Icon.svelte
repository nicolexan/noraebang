<script lang="ts" module>
	export type IconName =
		| 'disc'
		| 'list'
		| 'tag'
		| 'shuffle'
		| 'phone'
		| 'lock'
		| 'play'
		| 'pause'
		| 'prev'
		| 'next'
		| 'search'
		| 'logout'
		| 'music'
		| 'refresh';
</script>

<script lang="ts">
	let { name, size = 22 }: { name: IconName; size?: number } = $props();
</script>

<svg
	viewBox="0 0 24 24"
	width={size}
	height={size}
	fill="none"
	stroke="currentColor"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if name === 'disc'}
		<circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" />
	{:else if name === 'list'}
		<path d="M8 6h12M8 12h12M8 18h8M4 6h.01M4 12h.01M4 18h.01" />
	{:else if name === 'tag'}
		<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
		<circle cx="7.5" cy="7.5" r="1.2" />
	{:else if name === 'shuffle'}
		<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
	{:else if name === 'phone'}
		<rect x="6" y="2" width="12" height="20" rx="2.5" /><path d="M12 18h.01" />
	{:else if name === 'lock'}
		<rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
	{:else if name === 'play'}
		<path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />
	{:else if name === 'pause'}
		<path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none" />
	{:else if name === 'prev'}
		<path d="M11 6 3 12l8 6zM21 6l-8 6 8 6z" fill="currentColor" stroke="none" />
	{:else if name === 'next'}
		<path d="m13 6 8 6-8 6zM3 6l8 6-8 6z" fill="currentColor" stroke="none" />
	{:else if name === 'search'}
		<circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
	{:else if name === 'logout'}
		<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
	{:else if name === 'music'}
		<path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
	{:else if name === 'refresh'}
		<path d="M21 12a9 9 0 1 1-2.6-6.4M21 4v5h-5" />
	{/if}
</svg>
