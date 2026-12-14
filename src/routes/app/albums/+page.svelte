<script lang="ts">
	import { albums, type Album } from '#lib/albums.svelte.ts';
	import { library } from '#lib/library.svelte.ts';
	import CollectionList, { type CollectionRow } from '#lib/components/CollectionList.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ScrollRow from '#lib/components/ScrollRow.svelte';
	import SearchField from '#lib/components/SearchField.svelte';
	import SortMenu from '#lib/components/SortMenu.svelte';
	import Sleeve from '#lib/components/Sleeve.svelte';
	import ViewToggle, { type View } from '#lib/components/ViewToggle.svelte';

	type SortKey = 'artist' | 'title' | 'added' | 'year';
	const SORTS: { key: SortKey; label: string }[] = [
		{ key: 'artist', label: 'Artist' },
		{ key: 'title', label: 'Album title' },
		{ key: 'added', label: 'Recently added' },
		{ key: 'year', label: 'Release year' }
	];
	const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

	let query = $state('');
	let genre = $state<string | null>(null);
	let sort = $state<SortKey>('artist');
	let view = $state<View>('grid');

	/** An album's genres, most common first (an album can mix a few). */
	function genresOf(a: Album): string[] {
		const counts = new Map<string, number>();
		for (const t of a.tracks) counts.set(t.genre, (counts.get(t.genre) ?? 0) + 1);
		return [...counts].sort((x, y) => y[1] - x[1]).map(([g]) => g);
	}

	// Pinned albums show only in the pinned section (until unpinned); the rest are listed below.
	const unpinned = $derived(albums.all.filter((a) => !albums.isPinned(a.id)));

	/** Genre chips: how many (unpinned) albums have songs in each genre, most common first. */
	const genres = $derived.by(() => {
		const counts = new Map<string, number>();
		for (const a of unpinned) for (const g of genresOf(a)) counts.set(g, (counts.get(g) ?? 0) + 1);
		return [...counts].sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0]));
	});

	const visible = $derived.by(() => {
		const q = query.trim().toLowerCase();
		let list: Album[] = unpinned; // artist, then title
		if (genre) list = list.filter((a) => a.tracks.some((t) => t.genre === genre));
		if (q) list = list.filter((a) => a.title.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q));
		if (sort === 'title') list = [...list].sort((a, b) => collator.compare(a.title, b.title));
		if (sort === 'added') list = [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
		if (sort === 'year') list = [...list].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
		return list;
	});

	const rows = $derived<CollectionRow[]>(
		visible.map((a) => ({
			id: a.id,
			href: `/app/albums/${a.id}`,
			title: a.title,
			subtitle: a.artist,
			cover: a.artUrl,
			meta: a.year ? String(a.year) : '',
			genre: genresOf(a)[0],
			durationSec: a.durationSec,
			tracks: a.tracks,
			source: `album:${a.id}`,
			albumId: a.id
		}))
	);
</script>

<svelte:head>
	<title>Albums · noraebang</title>
</svelte:head>

<section class="head phone-hide">
	<h1>Albums</h1>
	{#if library.loaded}
		<p class="sub">{albums.all.length} {albums.all.length === 1 ? 'album' : 'albums'}</p>
	{/if}
</section>

{#if !library.loaded}
	<p class="state">Loading your albums…</p>
{:else if albums.all.length === 0}
	<div class="state empty neu">
		<h2>No albums yet</h2>
		<p>Albums appear automatically for songs with an album tag.</p>
		<a class="btn" href="/app/upload"><Icon name="upload" size={18} /> Upload music</a>
	</div>
{:else}
	<!-- Pinned albums: always big covers, whatever the view below. -->
	{#if albums.pinned.length}
		<section class="pinned cover-grid" aria-label="Pinned albums">
			{#each albums.pinned as { album: a } (a.id)}
				<Sleeve href="/app/albums/{a.id}" albumId={a.id} title={a.title} subtitle={a.artist} cover={a.artUrl} pinned />
			{/each}
		</section>
	{/if}

	<div class="toolbar" class:first={!albums.pinned.length}>
		<div class="genres">
			<ScrollRow label="Filter by genre">
				<button class="chip" aria-pressed={genre === null} onclick={() => (genre = null)}>All</button>
				{#each genres as [name, count] (name)}
					<button class="chip" aria-pressed={genre === name} onclick={() => (genre = genre === name ? null : name)}>
						{name} <span class="n">{count}</span>
					</button>
				{/each}
			</ScrollRow>
		</div>
		<div class="tools">
			<SearchField placeholder="Search albums or artists" bind:value={query} />
			<SortMenu options={SORTS} bind:value={sort} />
			<ViewToggle key="albums" bind:view />
		</div>
	</div>

	{#if unpinned.length === 0}
		<!-- everything is pinned: nothing more to list -->
	{:else if visible.length === 0}
		<p class="state">No albums match{query ? ` "${query}"` : ''}{genre ? ` in ${genre}` : ''}.</p>
	{:else if view === 'list'}
		<CollectionList {rows} />
	{:else}
		<div class="cover-grid">
			{#each visible as a (a.id)}
				<Sleeve
					href="/app/albums/{a.id}"
					albumId={a.id}
					title={a.title}
					subtitle={a.artist}
					cover={a.artUrl}
				/>
			{/each}
		</div>
	{/if}
{/if}

<style>
	.head {
		padding-block: 1rem 1.5rem;
	}
	h1 {
		font-size: clamp(2.2rem, 5vw, 3rem);
	}
	.sub {
		color: var(--muted);
		margin-top: 0.25rem;
	}
	.pinned {
		margin-bottom: 1.25rem;
	}
	/* Phones (no page title): the same gap above the pinned covers as below them. */
	@media (max-width: 720px), (max-height: 520px) {
		.pinned {
			margin-top: 2.5rem;
		}
		/* Nothing pinned: the search comes first, so it needs its own room under the top bar. */
		.toolbar.first {
			margin-top: 1.5rem;
		}
	}
	/* Like the Library: genre chips, then search · sort · view (stacked on narrow screens). */
	.toolbar {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin-bottom: 1.75rem;
	}
	.genres {
		flex: 1;
		min-width: 0;
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		flex: none;
	}
	.chip .n {
		margin-left: 0.25rem;
		opacity: 0.6;
		font-weight: 400;
	}
	@media (max-width: 760px) {
		.toolbar {
			flex-direction: column-reverse;
			align-items: stretch;
		}
		.tools :global(.search) {
			flex: 1;
			width: auto;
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
		margin: 0;
	}
</style>
