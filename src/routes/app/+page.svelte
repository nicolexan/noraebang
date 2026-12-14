<script lang="ts">
	import { albums } from '#lib/albums.svelte.ts';
	import { formatTime } from '#lib/format.ts';
	import { library } from '#lib/library.svelte.ts';
	import { player } from '#lib/player.svelte.ts';
	import { playlists } from '#lib/playlists.svelte.ts';
	import type { Track } from '#lib/types.ts';
	import { picker } from '#lib/ui.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import ScrollRow from '#lib/components/ScrollRow.svelte';
	import SearchField from '#lib/components/SearchField.svelte';
	import SortMenu from '#lib/components/SortMenu.svelte';
	import Sleeve from '#lib/components/Sleeve.svelte';
	import TrackList from '#lib/components/TrackList.svelte';

	type SortKey = 'artist' | 'title' | 'added' | 'genre';
	const SORTS: { key: SortKey; label: string }[] = [
		{ key: 'artist', label: 'Artist & album' },
		{ key: 'title', label: 'Title' },
		{ key: 'added', label: 'Recently added' },
		{ key: 'genre', label: 'Genre' }
	];
	const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

	let query = $state('');
	let genre = $state<string | null>(null);
	let sort = $state<SortKey>('artist');

	/** Genres with song counts, most common first. */
	const genres = $derived.by(() => {
		const counts = new Map<string, number>();
		for (const t of library.tracks) counts.set(t.genre, (counts.get(t.genre) ?? 0) + 1);
		return [...counts].sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0]));
	});

	const visible = $derived.by(() => {
		const q = query.trim().toLowerCase();
		let list: Track[] = library.tracks; // already in artist/album/track order
		if (genre) list = list.filter((t) => t.genre === genre);
		if (q) {
			list = list.filter((t) =>
				[t.title, t.artist, t.album, t.genre].some((f) => f?.toLowerCase().includes(q))
			);
		}
		if (sort === 'title') list = [...list].sort((a, b) => collator.compare(a.title, b.title));
		if (sort === 'added')
			list = [...list].sort((a, b) => (b.addedAt ?? '').localeCompare(a.addedAt ?? ''));
		if (sort === 'genre') list = [...list].sort((a, b) => collator.compare(a.genre, b.genre));
		return list;
	});

	const totalTime = $derived(
		formatTime(library.tracks.reduce((sum, t) => sum + (t.durationSec ?? 0), 0))
	);

	// The idle player bar's play/shuffle buttons start what's on screen.
	$effect(() => player.setContext('library', visible));

	/** Pinned playlists and albums together, in the order they were pinned. */
	const pinned = $derived(
		[
			...playlists.pinned.map((p) => ({
				key: `p:${p.id}`,
				href: `/app/playlists/${p.id}`,
				albumId: undefined as string | undefined,
				title: p.name,
				subtitle: `Playlist · ${p.trackIds.length} songs`,
				cover: p.coverUrl ?? firstArt(p.trackIds),
				pinnedAt: p.pinnedAt ?? ''
			})),
			...albums.pinned.map(({ album, pinnedAt }) => ({
				key: `a:${album.id}`,
				href: `/app/albums/${album.id}`,
				albumId: album.id as string | undefined,
				title: album.title,
				subtitle: `Album · ${album.artist}`,
				cover: album.artUrl,
				pinnedAt
			}))
		].sort((a, b) => a.pinnedAt.localeCompare(b.pinnedAt))
	);

	const firstArt = (ids: string[]) =>
		ids.map((id) => library.tracks.find((t) => t.id === id)?.artUrl).find(Boolean);
</script>

<svelte:head>
	<title>Library · noraebang</title>
</svelte:head>

<section class="head phone-hide">
	<div>
		<h1>Library</h1>
		{#if library.loaded}
			<p class="sub">
				{library.tracks.length}
				{library.tracks.length === 1 ? 'song' : 'songs'} · {totalTime}
			</p>
		{/if}
	</div>
</section>

{#if pinned.length}
	<section class="pinned cover-grid" aria-label="Pinned playlists and albums">
		{#each pinned as item (item.key)}
			<Sleeve href={item.href} albumId={item.albumId} title={item.title} subtitle={item.subtitle} cover={item.cover} pinned />
		{/each}
	</section>
{/if}

{#if !library.loaded && library.loading}
	<p class="state">Loading your library…</p>
{:else if !library.loaded && library.error}
	<div class="state">
		<p>Couldn't load your library. {library.error}</p>
		<button class="btn" onclick={() => library.load(true)}>
			<Icon name="refresh" size={18} /> Try again
		</button>
	</div>
{:else if library.tracks.length === 0}
	<div class="state empty neu">
		<h2>No songs yet</h2>
		<p>Upload some MP3s and they'll appear here in a few seconds.</p>
		<a class="btn" href="/app/upload"><Icon name="upload" size={18} /> Upload music</a>
	</div>
{:else}
	<div class="toolbar" class:first={!pinned.length}>
		<div class="genres">
			<ScrollRow label="Filter by genre">
				<button class="chip" aria-pressed={genre === null} onclick={() => (genre = null)}>All</button>
				{#each genres as [name, count] (name)}
					<button
						class="chip"
						aria-pressed={genre === name}
						onclick={() => (genre = genre === name ? null : name)}
					>
						{name} <span class="n">{count}</span>
					</button>
				{/each}
			</ScrollRow>
		</div>
		<div class="tools">
			<SearchField placeholder="Search songs, artists, albums" bind:value={query} />
			<SortMenu options={SORTS} bind:value={sort} />
		</div>
	</div>

	{#if visible.length === 0}
		<p class="state">No songs match{query ? ` "${query}"` : ''}{genre ? ` in ${genre}` : ''}.</p>
	{:else}
		<TrackList tracks={visible} onplay={(i) => player.playQueue(visible, i, { source: 'library' })}>
			{#snippet action(track)}
				<button
					class="icon-btn"
					aria-label="Add {track.title} to a playlist"
					title="Add to playlist"
					onclick={() => picker.open([track.id])}
				>
					<Icon name="plus" size={18} />
				</button>
			{/snippet}
		</TrackList>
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

	/* Same cover grid as the Albums and Playlists pages (.cover-grid in app.css). */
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

	.toolbar {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin-bottom: 1.25rem;
	}
	/* One line of genre chips; ScrollRow adds the arrows when it overflows. */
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

	/* Narrow screens: search + sort on top, genre chips scroll underneath. */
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
</style>
