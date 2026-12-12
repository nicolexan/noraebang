<script lang="ts">
	// Android app: download an album or playlist to the phone, or remove it again.
	//   cloud            in the cloud only (tap to download)
	//   progress ring    downloading (tap to stop)
	//   ↓ (accent)       downloaded (tap to remove from the phone)
	//   cloud + dot      downloaded, but songs were added since (tap to get them)
	import { collectionKey, downloads, formatBytes, type CollectionKind } from '#lib/downloads.svelte.ts';
	import type { Track } from '#lib/types.ts';
	import Icon from './Icon.svelte';

	let {
		kind,
		id,
		title,
		subtitle,
		tracks,
		cover
	}: {
		kind: CollectionKind;
		id: string;
		title: string;
		subtitle: string;
		tracks: Track[];
		/** a playlist's own cover, saved along with the songs */
		cover?: string;
	} = $props();

	const key = $derived(collectionKey(kind, id));
	const status = $derived(downloads.state(key, tracks));
	const progress = $derived(downloads.progress(key));
	const label = $derived(
		{
			none: 'Download to this phone',
			partial: 'Some songs aren’t downloaded yet: tap to download them',
			downloading: progress ? `Downloading ${progress.done} of ${progress.total}… (tap to stop)` : 'Waiting to download… (tap to stop)',
			done: 'Downloaded (tap to remove from this phone)'
		}[status]
	);

	function onclick() {
		if (status === 'downloading') downloads.cancel(key);
		else if (status === 'done') {
			const size = formatBytes(downloads.bytesOf(key));
			if (confirm(`Remove "${title}" from this phone? This frees up to ${size}. It stays in your library.`)) {
				void downloads.remove(key);
			}
		} else downloads.download(kind, id, title, subtitle, tracks, cover);
	}
</script>

{#if downloads.available}
	<button
		class="icon-btn download {status}"
		aria-label={label}
		title={label}
		disabled={!tracks.length}
		{onclick}
		style:--p={progress ? progress.done / Math.max(1, progress.total) : 0}
	>
		{#if status === 'downloading'}
			<span class="ring" aria-hidden="true"></span>
			<span class="count">{progress ? progress.done : 0}</span>
		{:else if status === 'done'}
			<Icon name="downloaded" size={20} />
		{:else}
			<Icon name="cloud" size={19} />
			{#if status === 'partial'}<span class="dot" aria-hidden="true"></span>{/if}
		{/if}
	</button>
{/if}

<style>
	.download {
		position: relative;
	}
	.done {
		color: var(--accent);
	}
	/* Progress ring around the button while downloading. */
	.ring {
		position: absolute;
		inset: 0.35rem;
		border-radius: 50%;
		background: conic-gradient(var(--accent) calc(var(--p) * 1turn), color-mix(in srgb, var(--muted) 25%, transparent) 0);
		mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2.5px));
		transition: background 0.3s ease;
	}
	.count {
		font-size: 0.72rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: var(--accent);
	}
	.dot {
		position: absolute;
		top: 0.45rem;
		right: 0.45rem;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--accent);
	}
	.icon-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}
</style>
