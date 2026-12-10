<script lang="ts">
	import { goto } from '$app/navigation';
	import { library } from '#lib/library.svelte.ts';
	import { playlists } from '#lib/playlists.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import PlaylistForm from '#lib/components/PlaylistForm.svelte';
	import Sleeve from '#lib/components/Sleeve.svelte';

	let creating = $state(false);

	const firstArt = (ids: string[]) =>
		ids.map((id) => library.tracks.find((t) => t.id === id)?.artUrl).find(Boolean);

	const unpinned = $derived(playlists.all.filter((p) => !p.pinned));
</script>

<svelte:head>
	<title>Playlists · noraebang</title>
</svelte:head>

<section class="head">
	<h1>Playlists</h1>
	<button class="btn" onclick={() => (creating = true)}>
		<Icon name="plus" size={18} /> New playlist
	</button>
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
	{#if playlists.pinned.length}
		<section aria-labelledby="pinned-title">
			<h2 id="pinned-title">Pinned</h2>
			<div class="grid">
				{#each playlists.pinned as p (p.id)}
					<Sleeve
						href="/app/playlists/{p.id}"
						title={p.name}
						subtitle="{p.trackIds.length} songs"
						cover={p.coverUrl ?? firstArt(p.trackIds)}
						pinned
					/>
				{/each}
			</div>
		</section>
	{/if}

	{#if unpinned.length}
		<section aria-labelledby="all-title">
			{#if playlists.pinned.length}<h2 id="all-title">All playlists</h2>{/if}
			<div class="grid">
				{#each unpinned as p (p.id)}
					<Sleeve
						href="/app/playlists/{p.id}"
						title={p.name}
						subtitle="{p.trackIds.length} songs"
						cover={p.coverUrl ?? firstArt(p.trackIds)}
					/>
				{/each}
			</div>
		</section>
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
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 1rem;
		padding-block: 1rem 1.5rem;
	}
	h1 {
		font-size: clamp(2.2rem, 5vw, 3rem);
	}
	h2 {
		font-size: 1.6rem;
		margin-bottom: 1.25rem;
	}
	section + section {
		margin-top: 2.5rem;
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
