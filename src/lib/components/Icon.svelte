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
		| 'refresh'
		| 'plus'
		| 'minus'
		| 'close'
		| 'pin'
		| 'edit'
		| 'trash'
		| 'image'
		| 'check'
		| 'upload'
		| 'chevron-left'
		| 'chevron-right'
		| 'grip'
		| 'chevron-down'
		| 'volume'
		| 'volume-low'
		| 'mute'
		| 'queue'
		| 'expand'
		| 'palette'
		| 'moon'
		| 'sun'
		| 'reset'
		| 'sliders'
		| 'library'
		| 'repeat'
		| 'repeat-one'
		| 'grid'
		| 'funnel'
		| 'cloud'
		| 'downloaded'
		| 'bucket';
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
	{:else if name === 'plus'}
		<path d="M12 5v14M5 12h14" />
	{:else if name === 'minus'}
		<path d="M5 12h14" />
	{:else if name === 'close'}
		<path d="M6 6l12 12M18 6 6 18" />
	{:else if name === 'pin'}
		<path d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6ZM12 15v6" />
	{:else if name === 'edit'}
		<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4" />
	{:else if name === 'trash'}
		<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
	{:else if name === 'image'}
		<rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="1.8" />
		<path d="m21 16-5-5-9 9" />
	{:else if name === 'check'}
		<path d="m5 12 5 5 9-10" />
	{:else if name === 'upload'}
		<path d="M12 16V4M7 9l5-5 5 5M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
	{:else if name === 'chevron-left'}
		<path d="m15 6-6 6 6 6" />
	{:else if name === 'chevron-right'}
		<path d="m9 6 6 6-6 6" />
	{:else if name === 'grip'}
		<g fill="currentColor" stroke="none">
			<circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
			<circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
			<circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
		</g>
	{:else if name === 'chevron-down'}
		<path d="m6 9 6 6 6-6" />
	{:else if name === 'volume'}
		<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11" />
	{:else if name === 'volume-low'}
		<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
	{:else if name === 'mute'}
		<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="m16 9.5 5 5M21 9.5l-5 5" />
	{:else if name === 'queue'}
		<path d="M4 6h13M4 11h13M4 16h7" /><path d="M15 14.5v6l5-3z" fill="currentColor" />
	{:else if name === 'expand'}
		<path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5" />
	{:else if name === 'palette'}
		<path
			d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.3-4-7.7-9-7.7Z"
		/>
		<circle cx="7.5" cy="11.5" r="1.1" fill="currentColor" stroke="none" />
		<circle cx="10" cy="7.5" r="1.1" fill="currentColor" stroke="none" />
		<circle cx="14.5" cy="7.5" r="1.1" fill="currentColor" stroke="none" />
		<circle cx="17" cy="11" r="1.1" fill="currentColor" stroke="none" />
	{:else if name === 'moon'}
		<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
	{:else if name === 'sun'}
		<circle cx="12" cy="12" r="4" />
		<path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
	{:else if name === 'reset'}
		<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />
	{:else if name === 'sliders'}
		<path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" />
	{:else if name === 'library'}
		<path d="M5 4v16M10 4v16M14.5 4.5l5 15" />
	{:else if name === 'cloud'}
		<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.2 4.7 4.7 0 0 0 7 18.5Z" />
	{:else if name === 'downloaded'}
		<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" />
		<path d="M12 7.5v8M8.5 12.5 12 16l3.5-3.5" stroke="var(--bg)" stroke-width="2" />
	{:else if name === 'bucket'}
		<path d="m10.5 3 8.6 8.6-7.2 7.2a2 2 0 0 1-2.8 0l-5.8-5.8a2 2 0 0 1 0-2.8l7.2-7.2M2.8 11.6h16.3" />
		<path d="M21 15.2s1.6 2 1.6 3.2a1.6 1.6 0 0 1-3.2 0c0-1.2 1.6-3.2 1.6-3.2Z" fill="currentColor" stroke-width="1" />
	{:else if name === 'funnel'}
		<path d="M4 5h16l-6.2 7.4V18l-3.6 1.8v-7.4Z" />
	{:else if name === 'grid'}
		<rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
		<rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
	{:else if name === 'repeat' || name === 'repeat-one'}
		<path d="m17 2.5 3.5 3.5L17 9.5" /><path d="M3.5 11.5V10a4 4 0 0 1 4-4h13" />
		<path d="M7 21.5 3.5 18 7 14.5" /><path d="M20.5 12.5V14a4 4 0 0 1-4 4h-13" />
		{#if name === 'repeat-one'}
			<path d="M10.4 10.2 12.4 8.9v6.2" stroke-width="2.2" />
		{/if}
	{/if}
</svg>
