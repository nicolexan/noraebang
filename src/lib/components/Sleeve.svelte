<script lang="ts">
	// A record sleeve with the vinyl peeking out (after the album-carousel inspiration).
	import Icon from './Icon.svelte';
	import Marquee from './Marquee.svelte';
	import Vinyl from './Vinyl.svelte';

	let {
		href,
		title,
		subtitle,
		cover,
		pinned = false,
		size = 'md'
	}: {
		href: string;
		title: string;
		subtitle?: string;
		cover?: string;
		pinned?: boolean;
		size?: 'sm' | 'md';
	} = $props();

	let failed = $state(false);
	let hovered = $state(false); // a long name scrolls while the card is hovered
	$effect(() => {
		void cover;
		failed = false;
	});
</script>

<a
	class="sleeve {size}"
	{href}
	onmouseenter={() => (hovered = true)}
	onmouseleave={() => (hovered = false)}
>
	<span class="record-wrap">
		<span class="vinyl"><Vinyl art={cover} /></span>
		<span class="cover">
			{#if cover && !failed}
				<img src={cover} alt="" loading="lazy" decoding="async" onerror={() => (failed = true)} />
			{:else}
				<Icon name="music" size={size === 'sm' ? 28 : 40} />
			{/if}
		</span>
		{#if pinned}
			<span class="pin" title="Pinned"><Icon name="pin" size={14} /></span>
		{/if}
	</span>
	<span class="text">
		<span class="title"><Marquee text={title} hovering={hovered} /></span>
		{#if subtitle}<span class="subtitle">{subtitle}</span>{/if}
	</span>
</a>

<style>
	.sleeve {
		--w: 180px;
		display: grid;
		gap: 0.9rem;
		width: calc(var(--w) * 1.28);
		max-width: 100%;
		color: var(--text);
		text-decoration: none;
	}
	.sleeve.sm {
		--w: 128px;
	}
	.record-wrap {
		position: relative;
		display: block;
		width: var(--w);
		aspect-ratio: 1;
	}
	.cover {
		position: relative;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		border-radius: 14px;
		overflow: hidden;
		background: var(--surface);
		color: var(--muted);
		box-shadow: var(--raise);
	}
	.cover img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.vinyl {
		position: absolute;
		top: 6%;
		left: 18%;
		width: 88%;
		aspect-ratio: 1;
		border-radius: 50%;
		box-shadow: var(--raise-sm);
		transition: transform 0.35s ease;
	}
	.sleeve:hover .vinyl,
	.sleeve:focus-visible .vinyl {
		transform: translateX(14%) rotate(40deg);
	}
	.pin {
		position: absolute;
		z-index: 2;
		top: 8px;
		left: 8px;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		background: var(--surface);
		color: var(--accent);
		box-shadow: var(--raise-sm);
	}
	.text {
		display: grid;
		width: var(--w);
	}
	.title,
	.subtitle {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.title {
		font-weight: 600;
	}
	.subtitle {
		color: var(--muted);
		font-size: 0.88rem;
	}
</style>
