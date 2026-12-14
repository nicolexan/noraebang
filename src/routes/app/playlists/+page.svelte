<script lang="ts">
	import { goto } from '$app/navigation';
	import { library } from '#lib/library.svelte.ts';
	import { playlists } from '#lib/playlists.svelte.ts';
	import type { Playlist, Track } from '#lib/types.ts';
	import { toast } from '#lib/ui.svelte.ts';
	import CollectionList, { type CollectionRow } from '#lib/components/CollectionList.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PlaylistForm from '#lib/components/PlaylistForm.svelte';
	import SearchField from '#lib/components/SearchField.svelte';
	import Sleeve from '#lib/components/Sleeve.svelte';
	import SortableGrid from '#lib/components/SortableGrid.svelte';
	import ViewToggle, { type View } from '#lib/components/ViewToggle.svelte';

	let creating = $state(false);
	let query = $state('');
	let view = $state<View>('grid');

	const songsOf = (p: Playlist): Track[] =>
		p.trackIds.map((id) => library.tracks.find((t) => t.id === id)).filter((t): t is Track => !!t);
	const coverOf = (p: Playlist) => p.coverUrl ?? songsOf(p).find((t) => t.artUrl)?.artUrl;

	// Pinned playlists on top (always big covers), then the rest; each in the order you dragged
	// them into. Search (and the grid/list switch) only apply to the rest.
	const pinned = $derived(playlists.all.filter((p) => p.pinned));
	const rest = $derived(playlists.all.filter((p) => !p.pinned));
	const shownRest = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return rest;
		return rest.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
	});

	const rows = $derived<CollectionRow[]>(
		shownRest.map((p) => {
			const tracks = songsOf(p);
			return {
				id: p.id,
				href: `/app/playlists/${p.id}`,
				title: p.name,
				subtitle: p.description || 'Playlist',
				cover: coverOf(p),
				meta: `${p.trackIds.length} ${p.trackIds.length === 1 ? 'song' : 'songs'}`,
				durationSec: tracks.reduce((sum, t) => sum + (t.durationSec ?? 0), 0),
				tracks,
				source: `playlist:${p.id}`
			};
		})
	);

	/** Save a new order for one group, keeping the other group where it is. */
	async function reorder(group: 'pinned' | 'rest', ids: string[]) {
		const all = group === 'pinned' ? [...ids, ...rest.map((p) => p.id)] : [...pinned.map((p) => p.id), ...ids];
		try {
			await playlists.setOrder(all);
		} catch {
			toast.show("Couldn't save the new order");
		}
	}
</script>

<svelte:head>
	<title>Playlists · noraebang</title>
</svelte:head>

{#snippet card(p: Playlist)}
	<Sleeve
		href="/app/playlists/{p.id}"
		title={p.name}
		subtitle="{p.trackIds.length} songs"
		cover={coverOf(p)}
		pinned={p.pinned}
	/>
{/snippet}

<section class="head phone-hide">
	<h1>Playlists</h1>
</section>

{#if !playlists.loaded && playlists.loading}
	<p class="state">Loading playlists…</p>
{:else if !playlists.loaded && playlists.error}
	<div class="state">
		<p>Couldn't load playlists. {playlists.error}</p>
		<button class="btn" onclick={() => playlists.load(true)}>
			<Icon name="refresh" size={18} /> Try again
		</button>
	</div>
{:else if playlists.items.length === 0}
	<div class="state empty neu">
		<h2>No playlists yet</h2>
		<p>Create one here, or use the ＋ button next to any song in your library.</p>
		<button class="btn" onclick={() => (creating = true)}>
			<Icon name="plus" size={18} /> New playlist
		</button>
	</div>
{:else}
	{#if pinned.length}
		<section class="pinned">
			<SortableGrid
				label="Pinned playlists"
				items={pinned}
				item={card}
				onreorder={(ids) => reorder('pinned', ids)}
			/>
		</section>
	{/if}

	<div class="toolbar" class:first={!pinned.length}>
		<SearchField placeholder="Search playlists" bind:value={query} />
		<button class="btn new" onclick={() => (creating = true)}>
			<Icon name="plus" size={18} /> <span>New playlist</span>
		</button>
		<ViewToggle key="playlists" bind:view />
	</div>

	{#if shownRest.length === 0}
		{#if query}<p class="state">No playlists match "{query}".</p>{/if}
	{:else if view === 'list'}
		<CollectionList {rows} />
	{:else}
		<SortableGrid
			label="Playlists"
			items={shownRest}
			item={card}
			disabled={!!query.trim()}
			onreorder={(ids) => reorder('rest', ids)}
		/>
	{/if}
{/if}

<PlaylistForm
	open={creating}
	title="New playlist"
	submitLabel="Create"
	onclose={() => (creating = false)}
	onsave={async ({ name, description }) => {
		const p = await playlists.create(name, description);
		await goto(`/app/playlists/${p.id}`);
	}}
/>

<style>
	.head {
		padding-block: 1rem 1.5rem;
	}
	h1 {
		font-size: clamp(2.2rem, 5vw, 3rem);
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
	/* Search, then New playlist and the grid/list switch. */
	.toolbar {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		margin-bottom: 1.75rem;
	}
	/* The search takes all the width the buttons leave. */
	.toolbar :global(.search) {
		flex: 1;
		width: auto;
		max-width: none;
	}
	.new {
		flex: none;
		padding: 0.55rem 1.1rem;
		font-size: 0.9rem;
	}
	@media (max-width: 520px) {
		/* Just the ＋ on small phones, so the search gets the room. */
		.new span {
			display: none;
		}
		.new {
			padding: 0;
			width: 2.6rem;
			height: 2.6rem;
			justify-content: center;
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
