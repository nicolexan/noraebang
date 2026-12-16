<script lang="ts">
	// Android app's Cloud tab, top half: what's downloaded to this phone and how much room it
	// takes, with a way to remove things. (Downloading happens on each album/playlist page.)
	import { albums } from '#lib/albums.svelte.ts';
	import { downloads, formatBytes, type DownloadEntry } from '#lib/downloads.svelte.ts';
	import { library } from '#lib/library.svelte.ts';
	import { playlists } from '#lib/playlists.svelte.ts';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';

	const entries = $derived(downloads.list);
	const songCount = $derived(Object.keys(downloads.files).length);

	function coverOf(e: DownloadEntry): string | undefined {
		if (e.kind === 'album') return albums.get(e.id)?.artUrl;
		const p = playlists.get(e.id);
		if (p?.coverUrl) return p.coverUrl;
		const ids = p?.trackIds ?? e.trackIds;
		return ids.map((id) => library.tracks.find((t) => t.id === id)?.artUrl).find(Boolean);
	}

	function remove(e: DownloadEntry) {
		const size = formatBytes(downloads.bytesOf(e.key));
		if (confirm(`Remove "${e.title}" from this phone? This frees up to ${size}. It stays in your library.`)) {
			void downloads.remove(e.key);
		}
	}

	function removeAll() {
		if (confirm(`Remove all downloads from this phone? This frees ${formatBytes(downloads.totalBytes)}.`)) {
			void downloads.removeAll();
		}
	}
</script>

<section class="downloads" aria-labelledby="downloads-title">
	<header>
		<div>
			<h2 id="downloads-title">On this phone</h2>
			<p class="sub">
				{formatBytes(downloads.totalBytes)} · {songCount} {songCount === 1 ? 'song' : 'songs'}
				{#if downloads.job}
					· downloading {downloads.job.done}/{downloads.job.trackIds.length}…
				{/if}
			</p>
		</div>
		{#if entries.length}
			<button class="btn small" onclick={removeAll}>Remove all</button>
		{/if}
	</header>

	{#if entries.length === 0}
		<p class="empty">
			Nothing downloaded yet. Open an album or playlist and tap <Icon name="cloud" size={16} /> to keep
			it on this phone for listening offline.
		</p>
	{:else}
		<ul>
			{#each entries as e (e.key)}
				{@const progress = downloads.progress(e.key)}
				<li>
					<a class="item" href="/app/{e.kind === 'album' ? 'albums' : 'playlists'}/{e.id}">
						<Cover src={coverOf(e)} size={46} />
						<span class="main">
							<span class="title">{e.title}</span>
							<span class="meta">
								{e.kind === 'album' ? 'Album' : 'Playlist'} · {e.trackIds.length}
								{e.trackIds.length === 1 ? 'song' : 'songs'}
								{#if progress}· {progress.done}/{progress.total}…{/if}
							</span>
						</span>
						<span class="size">{formatBytes(downloads.bytesOf(e.key))}</span>
					</a>
					<button class="icon-btn" aria-label="Remove {e.title} from this phone" title="Remove download" onclick={() => remove(e)}>
						<Icon name="trash" size={16} />
					</button>
				</li>
			{/each}
		</ul>
	{/if}
	{#if downloads.error}<p class="error">Some songs couldn't be downloaded: {downloads.error}</p>{/if}
</section>

<style>
	.downloads {
		display: grid;
		gap: 1rem;
		margin-block: 2.5rem; /* room under the top bar, and before Upload */
	}
	header {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 1rem;
	}
	h2 {
		font-size: 1.6rem;
	}
	.sub {
		color: var(--muted);
		font-size: 0.9rem;
		font-variant-numeric: tabular-nums;
	}
	.btn.small {
		padding: 0.5rem 1rem;
		font-size: 0.85rem;
	}
	.empty {
		color: var(--muted);
		font-size: 0.92rem;
	}
	.empty :global(svg) {
		vertical-align: -3px;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: 18px;
		box-shadow: var(--raise-sm);
	}
	.item {
		flex: 1;
		min-width: 0;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.8rem;
		padding: 0.55rem 0.7rem;
		color: var(--text);
		text-decoration: none;
	}
	.main {
		display: grid;
		min-width: 0;
	}
	.title,
	.meta {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.title {
		font-weight: 600;
	}
	.meta,
	.size {
		color: var(--muted);
		font-size: 0.85rem;
		font-variant-numeric: tabular-nums;
	}
	li .icon-btn {
		flex: none;
		width: 2.2rem;
		height: 2.2rem;
		margin-right: 0.6rem;
		color: var(--muted);
	}
	.error {
		color: var(--danger);
		font-size: 0.88rem;
	}
</style>
