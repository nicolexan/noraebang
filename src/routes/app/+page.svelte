<script lang="ts">
	import { formatTime } from '#lib/format.ts';
	import { library } from '#lib/library.svelte.ts';
	import { player } from '#lib/player.svelte.ts';
	import Cover from '#lib/components/Cover.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let query = $state('');

	const visible = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return library.tracks;
		return library.tracks.filter((t) =>
			[t.title, t.artist, t.album, t.genre].some((field) => field?.toLowerCase().includes(q))
		);
	});

	const totalTime = $derived(
		formatTime(library.tracks.reduce((sum, t) => sum + (t.durationSec ?? 0), 0))
	);
</script>

<svelte:head>
	<title>Library · noraebang</title>
</svelte:head>

<section class="head">
	<div>
		<h1>Library</h1>
		{#if library.loaded}
			<p class="sub">
				{library.tracks.length}
				{library.tracks.length === 1 ? 'song' : 'songs'} · {totalTime}
			</p>
		{/if}
	</div>

	<label class="search">
		<Icon name="search" size={18} />
		<input type="search" placeholder="Search songs, artists, albums" bind:value={query} />
	</label>
</section>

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
		<p>Upload MP3s to your folder in the library bucket and they'll appear here in a few seconds.</p>
	</div>
{:else if visible.length === 0}
	<p class="state">No songs match "{query}".</p>
{:else}
	<ol class="tracks">
		{#each visible as track, i (track.id)}
			{@const active = player.current?.id === track.id}
			<li>
				<button
					class="row"
					class:active
					aria-current={active ? 'true' : undefined}
					onclick={() => player.playQueue(visible, i)}
				>
					<span class="art">
						<Cover src={track.artUrl} size={46} />
						{#if active}
							<span class="eq" class:paused={!player.playing} aria-hidden="true">
								<i></i><i></i><i></i>
							</span>
						{/if}
					</span>
					<span class="main">
						<span class="title">{track.title}</span>
						<span class="artist">{track.artist}</span>
					</span>
					<span class="album">{track.album}</span>
					<span class="genre">{track.genre}</span>
					<span class="dur">{formatTime(track.durationSec)}</span>
				</button>
			</li>
		{/each}
	</ol>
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
	.search {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: min(340px, 100%);
		padding: 0.7rem 1.1rem;
		border-radius: 999px;
		box-shadow: var(--inset);
		color: var(--muted);
	}
	.search input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		outline: none;
	}
	.search:focus-within {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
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

	.tracks {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	.row {
		width: 100%;
		display: grid;
		grid-template-columns: auto minmax(0, 2fr) minmax(0, 1.4fr) minmax(0, 0.8fr) 3.5rem;
		align-items: center;
		gap: 1rem;
		padding: 0.6rem 1rem;
		border: 0;
		border-radius: 18px;
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: box-shadow 0.15s ease;
	}
	.row:hover {
		box-shadow: var(--raise-sm);
	}
	.row.active {
		box-shadow: var(--raise);
	}
	.art {
		position: relative;
	}
	.main {
		display: grid;
		min-width: 0;
	}
	.title,
	.artist,
	.album,
	.genre {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.title {
		font-weight: 600;
	}
	.active .title {
		color: var(--accent);
	}
	.artist,
	.album,
	.genre,
	.dur {
		color: var(--muted);
		font-size: 0.92rem;
	}
	.dur {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	/* Little equalizer over the cover of the playing song. */
	.eq {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: end;
		justify-content: center;
		gap: 3px;
		padding-bottom: 12px;
		border-radius: 12px;
		background: color-mix(in srgb, var(--bg) 55%, transparent);
	}
	.eq i {
		width: 4px;
		height: 18px;
		border-radius: 2px;
		background: var(--accent);
		transform-origin: bottom;
		animation: eq 0.9s ease-in-out infinite;
	}
	.eq i:nth-child(2) {
		animation-delay: -0.3s;
	}
	.eq i:nth-child(3) {
		animation-delay: -0.6s;
	}
	.eq.paused i {
		animation-play-state: paused;
	}
	@keyframes eq {
		0%,
		100% {
			transform: scaleY(0.3);
		}
		50% {
			transform: scaleY(1);
		}
	}

	@media (max-width: 720px) {
		.row {
			grid-template-columns: auto minmax(0, 1fr) 3rem;
		}
		.album,
		.genre {
			display: none;
		}
	}
</style>
