<script lang="ts">
	// Side panel on a playlist page: the whole library with checkboxes and search, to add
	// many songs at once. Opened with views.addSongsTo = playlistId.
	import { fly } from 'svelte/transition';
	import { formatTime } from '#lib/format.ts';
	import { library } from '#lib/library.svelte.ts';
	import { playlists } from '#lib/playlists.svelte.ts';
	import { toast, views } from '#lib/ui.svelte.ts';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import SearchField from './SearchField.svelte';

	const SHOW_MAX = 300; // big libraries: render the first matches, ask to search for the rest

	let query = $state('');
	let selected = $state<string[]>([]);
	let saving = $state(false);

	const playlist = $derived(views.addSongsTo ? playlists.get(views.addSongsTo) : undefined);
	const inPlaylist = $derived(new Set(playlist?.trackIds ?? []));
	const chosen = $derived(new Set(selected));

	const matches = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return library.tracks;
		return library.tracks.filter((t) =>
			[t.title, t.artist, t.album, t.genre].some((f) => f?.toLowerCase().includes(q))
		);
	});
	const shown = $derived(matches.slice(0, SHOW_MAX));
	// Songs on screen that could still be added.
	const addable = $derived(shown.filter((t) => !inPlaylist.has(t.id)));
	const allShownChosen = $derived(addable.length > 0 && addable.every((t) => chosen.has(t.id)));

	// Start fresh whenever the panel opens for a (different) playlist.
	$effect(() => {
		void views.addSongsTo;
		selected = [];
		query = '';
	});

	function toggle(id: string) {
		selected = chosen.has(id) ? selected.filter((s) => s !== id) : [...selected, id];
	}

	function toggleAllShown() {
		if (allShownChosen) {
			const drop = new Set(addable.map((t) => t.id));
			selected = selected.filter((s) => !drop.has(s));
		} else {
			selected = [...new Set([...selected, ...addable.map((t) => t.id)])];
		}
	}

	async function add() {
		if (!playlist || !selected.length || saving) return;
		saving = true;
		try {
			const n = await playlists.addTracks(playlist.id, selected);
			toast.show(`Added ${n} ${n === 1 ? 'song' : 'songs'} to ${playlist.name}`);
			selected = [];
		} catch {
			toast.show("Couldn't add the songs");
		} finally {
			saving = false;
		}
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && playlist && !views.nowPlaying && !document.querySelector('dialog[open]'))
			views.addSongsTo = null;
	}}
/>

{#if playlist}
	<aside class="panel neu" aria-label="Add songs to {playlist.name}" transition:fly={{ x: 40, duration: 180 }}>
		<header>
			<div class="heading">
				<h2>Add songs</h2>
				<p class="to">to {playlist.name}</p>
			</div>
			<button class="icon-btn" aria-label="Close" title="Close" onclick={() => (views.addSongsTo = null)}>
				<Icon name="close" size={18} />
			</button>
		</header>

		<div class="tools">
			<SearchField placeholder="Search your library" bind:value={query} />
			{#if addable.length}
				<button class="select-all" role="checkbox" aria-checked={allShownChosen} onclick={toggleAllShown}>
					<span class="box" class:on={allShownChosen} aria-hidden="true">
						{#if allShownChosen}<Icon name="check" size={13} />{/if}
					</span>
					Select all {query.trim() ? 'matches' : 'shown'} ({addable.length})
				</button>
			{/if}
		</div>

		<div class="scroll">
			{#if !library.loaded}
				<p class="empty">Loading your library…</p>
			{:else if shown.length === 0}
				<p class="empty">No songs match "{query}".</p>
			{:else}
				<ul>
					{#each shown as t (t.id)}
						{@const added = inPlaylist.has(t.id)}
						{@const on = chosen.has(t.id)}
						<li>
							<button
								class="row"
								class:on
								role="checkbox"
								aria-checked={added || on}
								disabled={added}
								onclick={() => toggle(t.id)}
							>
								<Cover src={t.artUrl} size={40} />
								<span class="text">
									<span class="title">{t.title}</span>
									<span class="artist">{t.artist} · {formatTime(t.durationSec)}</span>
								</span>
								{#if added}
									<span class="added">Added</span>
								{:else}
									<span class="box" class:on aria-hidden="true">
										{#if on}<Icon name="check" size={13} />{/if}
									</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
				{#if matches.length > SHOW_MAX}
					<p class="empty">Showing {SHOW_MAX} of {matches.length}. Search to find more.</p>
				{/if}
			{/if}
		</div>

		<footer>
			<button class="btn add" disabled={!selected.length || saving} onclick={add}>
				<Icon name="plus" size={18} />
				{saving
					? 'Adding…'
					: selected.length
						? `Add ${selected.length} ${selected.length === 1 ? 'song' : 'songs'}`
						: 'Select songs to add'}
			</button>
		</footer>
	</aside>
{/if}

<style>
	.panel {
		position: fixed;
		z-index: 40;
		top: calc(1rem + var(--sa-top));
		right: 1rem;
		bottom: calc(var(--dock) + 1rem);
		width: min(var(--side-w), 100% - 2rem);
		display: grid;
		grid-template-rows: auto auto minmax(0, 1fr) auto;
		border-radius: 24px;
		overflow: hidden;
	}
	/* Full height beside the player bar on wide screens (the bar narrows to make room). */
	@media (min-width: 1280px) {
		.panel {
			bottom: 1rem;
		}
	}
	header {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 1.1rem 1.1rem 0.25rem 1.4rem;
	}
	.heading {
		min-width: 0;
	}
	h2 {
		font-size: 1.6rem;
	}
	.to {
		color: var(--muted);
		font-size: 0.85rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	header .icon-btn {
		flex: none;
		width: 2.2rem;
		height: 2.2rem;
	}
	.tools {
		display: grid;
		gap: 0.6rem;
		padding: 0.75rem 1.1rem 0.5rem;
	}
	.tools :global(.search) {
		width: 100%;
	}
	.select-all {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		justify-self: start;
		padding: 0.25rem 0.3rem;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}
	.select-all:hover {
		color: var(--text);
	}
	.scroll {
		overflow-y: auto;
		padding: 0.25rem 0.75rem 0.75rem;
		scrollbar-width: thin;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.2rem;
	}
	.row {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.4rem 0.6rem;
		border: 0;
		border-radius: 14px;
		background: none;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.row:hover:not(:disabled),
	.row.on {
		box-shadow: var(--raise-sm);
	}
	.row:disabled {
		cursor: default;
		opacity: 0.55;
	}
	.text {
		flex: 1;
		min-width: 0;
		display: grid;
	}
	.title,
	.artist {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.title {
		font-weight: 600;
		font-size: 0.92rem;
	}
	.artist {
		color: var(--muted);
		font-size: 0.8rem;
	}
	.added {
		flex: none;
		color: var(--muted);
		font-size: 0.75rem;
	}
	/* Same round checkbox as the "Add to playlist" picker. */
	.box {
		flex: none;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		box-shadow: var(--inset);
		color: var(--bg);
	}
	.box.on {
		background: var(--accent);
		box-shadow: none;
	}
	footer {
		padding: 0.75rem 1.1rem 1.1rem;
	}
	.add {
		width: 100%;
		justify-content: center;
	}
	.add:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.empty {
		margin: 0.5rem 0.6rem;
		color: var(--muted);
		font-size: 0.9rem;
	}
</style>
