<script lang="ts">
	import { albums, type Album } from '#lib/albums.svelte.ts';
	import { library } from '#lib/library.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Sleeve from '#lib/components/Sleeve.svelte';

	type SortKey = 'artist' | 'title' | 'added' | 'year';
	const SORTS: { key: SortKey; label: string }[] = [
		{ key: 'artist', label: 'Artist' },
		{ key: 'title', label: 'Album title' },
		{ key: 'added', label: 'Recently added' },
		{ key: 'year', label: 'Release year' }
	];
	const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

	let query = $state('');
	let sort = $state<SortKey>('artist');

	const visible = $derived.by(() => {
		const q = query.trim().toLowerCase();
		let list: Album[] = albums.all; // artist, then title
		if (q) list = list.filter((a) => a.title.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q));
		if (sort === 'title') list = [...list].sort((a, b) => collator.compare(a.title, b.title));
		if (sort === 'added') list = [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
		if (sort === 'year') list = [...list].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
		return list;
	});
</script>

<svelte:head>
	<title>Albums · noraebang</title>
</svelte:head>

<section class="head">
	<div>
		<h1>Albums</h1>
		{#if library.loaded}
			<p class="sub">{albums.all.length} {albums.all.length === 1 ? 'album' : 'albums'}</p>
		{/if}
	</div>
	<div class="tools">
		<label class="search">
			<Icon name="search" size={18} />
			<input type="search" placeholder="Search albums or artists" bind:value={query} />
		</label>
		<label>
			<span class="visually-hidden">Sort by</span>
			<select bind:value={sort}>
				{#each SORTS as s (s.key)}<option value={s.key}>{s.label}</option>{/each}
			</select>
		</label>
	</div>
</section>

{#if !library.loaded}
	<p class="state">Loading your albums…</p>
{:else if albums.all.length === 0}
	<div class="state empty neu">
		<h2>No albums yet</h2>
		<p>Albums appear automatically for songs with an album tag.</p>
		<a class="btn" href="/app/upload"><Icon name="upload" size={18} /> Upload music</a>
	</div>
{:else if visible.length === 0}
	<p class="state">No albums match "{query}".</p>
{:else}
	<div class="grid">
		{#each visible as a (a.id)}
			<Sleeve
				href="/app/albums/{a.id}"
				title={a.title}
				subtitle={a.artist}
				cover={a.artUrl}
				pinned={albums.isPinned(a.id)}
			/>
		{/each}
	</div>
{/if}

<style>
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 1.25rem;
		padding-block: 1rem 1.75rem;
	}
	h1 {
		font-size: clamp(2.2rem, 5vw, 3rem);
	}
	.sub {
		color: var(--muted);
		margin-top: 0.25rem;
	}
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.9rem;
		align-items: center;
	}
	.search {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: min(280px, 100%);
		padding: 0.6rem 1.1rem;
		border-radius: 999px;
		box-shadow: var(--inset);
		color: var(--muted);
	}
	.search input {
		flex: 1;
		min-width: 0;
		padding: 0;
		box-shadow: none;
		background: none;
		outline: none;
	}
	.search:focus-within {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
	select {
		width: auto;
		padding: 0.55rem 2.4rem 0.55rem 1rem;
		font-size: 0.9rem;
		border-radius: 999px;
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
		gap: 2rem 1.5rem;
	}
	@media (max-width: 520px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.grid :global(.sleeve) {
			--w: calc((100vw - 4rem) / 2 / 1.28);
		}
		.search {
			width: 100%;
		}
	}
	.state {
		display: grid;
		justify-items: start;
		gap: 1rem;
		color: var(--muted);
		padding-block: 2rem;
	}
	.empty {
		padding: 2rem;
		justify-items: center;
		text-align: center;
	}
	.empty h2 {
		color: var(--text);
		font-size: 1.8rem;
	}
</style>
