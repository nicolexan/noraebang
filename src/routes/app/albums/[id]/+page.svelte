<script lang="ts">
	import { page } from '$app/state';
	import { albums } from '#lib/albums.svelte.ts';
	import { formatTime } from '#lib/format.ts';
	import { library } from '#lib/library.svelte.ts';
	import { player } from '#lib/player.svelte.ts';
	import { editor, picker, toast } from '#lib/ui.svelte.ts';
	import DownloadButton from '#lib/components/DownloadButton.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import TrackList from '#lib/components/TrackList.svelte';
	import Vinyl from '#lib/components/Vinyl.svelte';

	const album = $derived(albums.get(page.params.id ?? ''));
	const tracks = $derived(album?.tracks ?? []);
	const source = $derived(`album:${album?.id}`);
	const playingThis = $derived(player.isPlayingFrom(source));
	const pinned = $derived(album ? albums.isPinned(album.id) : false);

	$effect(() => player.setContext(source, tracks));

	function playOrPause() {
		if (playingThis) player.toggle();
		else player.playQueue(tracks, 0, { shuffle: false, source });
	}

	function shufflePlay() {
		if (playingThis) player.shuffleOn();
		else player.playQueue(tracks, -1, { shuffle: true, source });
	}

	async function pin() {
		if (!album) return;
		try {
			const nowPinned = await albums.togglePin(album.id);
			toast.show(nowPinned ? 'Pinned to your library' : 'Unpinned');
		} catch {
			toast.show("Couldn't update the pin");
		}
	}
</script>

<svelte:head>
	<title>{album?.title ?? 'Album'} · noraebang</title>
</svelte:head>

{#if !library.loaded}
	<p class="state">Loading…</p>
{:else if !album}
	<div class="state">
		<h1>Album not found</h1>
		<a class="btn" href="/app/albums">All albums</a>
	</div>
{:else}
	<section class="hero">
		<div class="art">
			<span class="vinyl"><Vinyl art={album.artUrl} spinning={playingThis && player.playing} /></span>
			<span class="cover">
				{#if album.artUrl}
					<img src={album.artUrl} alt="" onerror={() => library.artFailed()} />
				{:else}
					<Icon name="disc" size={48} />
				{/if}
			</span>
		</div>

		<div class="info">
			<p class="eyebrow">Album</p>
			<h1>{album.title}</h1>
			<p class="artist">{album.artist}</p>
			<p class="meta">
				{#if album.year}{album.year} · {/if}{tracks.length}
				{tracks.length === 1 ? 'song' : 'songs'} · {formatTime(album.durationSec)}
			</p>

			<div class="actions">
				<button
					class="icon-btn big"
					aria-label={playingThis && player.playing ? 'Pause' : 'Play'}
					onclick={playOrPause}
				>
					<Icon name={playingThis && player.playing ? 'pause' : 'play'} />
				</button>
				<button
					class="icon-btn"
					aria-label="Shuffle play"
					title="Shuffle play"
					aria-pressed={playingThis && player.shuffle}
					onclick={shufflePlay}
				>
					<Icon name="shuffle" size={18} />
				</button>
				<button
					class="icon-btn"
					aria-label={pinned ? 'Unpin' : 'Pin'}
					aria-pressed={pinned}
					title={pinned ? 'Unpin' : 'Pin to library'}
					onclick={pin}
				>
					<Icon name="pin" size={18} />
				</button>
				<DownloadButton kind="album" id={album.id} title={album.title} subtitle={album.artist} {tracks} />
				<button
					class="icon-btn"
					aria-label="Add album to a playlist"
					title="Add album to a playlist"
					onclick={() => picker.open(tracks.map((t) => t.id))}
				>
					<Icon name="plus" size={18} />
				</button>
				{#if editor.mode}
					<button
						class="icon-btn"
						aria-label="Edit album details"
						title="Edit album"
						onclick={() => editor.editAlbum(album.id)}
					>
						<Icon name="edit" size={18} />
					</button>
				{/if}
			</div>
		</div>
	</section>

	<TrackList {tracks} onplay={(i) => player.playQueue(tracks, i, { source })}>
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

<style>
	.hero {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: clamp(1.5rem, 5vw, 3.5rem);
		align-items: center;
		padding-block: 1rem 2.5rem;
	}
	.art {
		position: relative;
		width: clamp(180px, 28vw, 260px);
		aspect-ratio: 1;
		margin-right: clamp(2rem, 6vw, 4.5rem);
	}
	.cover {
		position: relative;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		border-radius: 18px;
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
		top: 5%;
		left: 30%;
		width: 90%;
		aspect-ratio: 1;
		border-radius: 50%;
		box-shadow: var(--raise-sm);
	}
	.info {
		min-width: 0;
		display: grid;
		gap: 0.5rem;
	}
	.eyebrow {
		font-size: 0.9rem;
		font-weight: 600;
	}
	h1 {
		font-size: clamp(2.2rem, 5vw, 3.4rem);
		overflow-wrap: anywhere;
	}
	.artist {
		font-size: 1.15rem;
		font-weight: 600;
	}
	.meta {
		color: var(--muted);
		font-size: 0.92rem;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.9rem;
		margin-top: 0.75rem;
	}
	.actions .icon-btn {
		width: 2.75rem;
		height: 2.75rem;
	}
	.actions .icon-btn.big {
		width: 3.75rem;
		height: 3.75rem;
	}
	.actions .icon-btn[aria-pressed='true'] {
		color: var(--accent);
	}
	.state {
		display: grid;
		justify-items: start;
		gap: 1rem;
		color: var(--muted);
		padding-block: 2rem;
	}
	@media (max-width: 640px) {
		.hero {
			grid-template-columns: 1fr;
			justify-items: center;
			text-align: center;
			padding-top: 3.75rem; /* about a button's height more room under the top bar */
		}
		/* The cover itself is centred; its record just peeks out to the right. */
		.art {
			margin-right: 0;
		}
		.info {
			justify-items: center;
		}
		.actions {
			justify-content: center;
		}
	}
</style>
