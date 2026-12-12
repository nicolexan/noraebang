<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { formatTime } from '#lib/format.ts';
	import { library } from '#lib/library.svelte.ts';
	import { player } from '#lib/player.svelte.ts';
	import { playlists } from '#lib/playlists.svelte.ts';
	import type { Track } from '#lib/types.ts';
	import { toast, views } from '#lib/ui.svelte.ts';
	import DownloadButton from '#lib/components/DownloadButton.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PlaylistForm from '#lib/components/PlaylistForm.svelte';
	import TrackList from '#lib/components/TrackList.svelte';
	import Vinyl from '#lib/components/Vinyl.svelte';

	const playlist = $derived(playlists.get(page.params.id ?? ''));

	// Songs in playlist order; IDs of songs since removed from the library are skipped.
	const tracks = $derived.by(() => {
		const byId = new Map(library.tracks.map((t) => [t.id, t]));
		return (playlist?.trackIds ?? []).map((id) => byId.get(id)).filter((t): t is Track => !!t);
	});
	const total = $derived(formatTime(tracks.reduce((s, t) => s + (t.durationSec ?? 0), 0)));
	const cover = $derived(playlist?.coverUrl ?? tracks.find((t) => t.artUrl)?.artUrl);

	const source = $derived(`playlist:${playlist?.id}`);
	const playingThis = $derived(player.isPlayingFrom(source));
	$effect(() => player.setContext(source, tracks));

	/**
	 * Shuffle button: if this playlist is already playing, keep the current song and shuffle
	 * the rest (no-op if already shuffled); otherwise start the playlist shuffled.
	 */
	function shufflePlay() {
		if (playingThis) player.shuffleOn();
		else player.playQueue(tracks, -1, { shuffle: true, source });
	}

	/** Big button: pause/resume while this playlist is playing, otherwise start it. */
	function playOrPause() {
		if (playingThis) player.toggle();
		else player.playQueue(tracks, 0, { shuffle: false, source });
	}

	/** Drag-to-reorder: move one song, save the new order, and let the player follow it. */
	function reorder(from: number, to: number) {
		if (!playlist) return;
		const moved = [...tracks];
		const [track] = moved.splice(from, 1);
		moved.splice(to, 0, track);
		const ids = moved.map((t) => t.id);
		// Keep IDs of songs that aren't in the library right now (not shown), at the end.
		const hidden = playlist.trackIds.filter((id) => !ids.includes(id));
		player.reorderSource(source, moved);
		playlists.reorder(playlist.id, [...ids, ...hidden]).catch(() => {
			toast.show("Couldn't save the new order");
			player.reorderSource(source, tracks);
		});
	}

	// The "add songs" panel belongs to this page: close it when leaving or switching playlists.
	// (Keyed on the URL's ID, not the playlist object, which is replaced on every edit.)
	const pageId = $derived(page.params.id);
	$effect(() => {
		const id = pageId;
		return () => {
			if (views.addSongsTo === id) views.addSongsTo = null;
		};
	});

	let editing = $state(false);
	let uploading = $state(false);
	let fileInput = $state<HTMLInputElement>();

	async function onCoverPicked(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (!file || !playlist) return;
		uploading = true;
		try {
			await playlists.setCover(playlist.id, file);
			toast.show('Cover updated');
		} catch (err) {
			toast.show(err instanceof Error ? err.message : "Couldn't update the cover");
		} finally {
			uploading = false;
		}
	}

	async function remove() {
		if (!playlist || !confirm(`Delete "${playlist.name}"? Your songs stay in the library.`)) return;
		try {
			await playlists.remove(playlist.id);
			toast.show('Playlist deleted');
			await goto('/app/playlists');
		} catch {
			toast.show("Couldn't delete the playlist");
		}
	}

	async function pin() {
		if (!playlist) return;
		const wasPinned = playlist.pinned;
		try {
			await playlists.togglePin(playlist.id);
			toast.show(wasPinned ? 'Unpinned' : 'Pinned to your library');
		} catch {
			toast.show("Couldn't update the pin");
		}
	}
</script>

<svelte:head>
	<title>{playlist?.name ?? 'Playlist'} · noraebang</title>
</svelte:head>

{#if !playlists.loaded}
	<p class="state">Loading…</p>
{:else if !playlist}
	<div class="state">
		<h1>Playlist not found</h1>
		<a class="btn" href="/app/playlists">All playlists</a>
	</div>
{:else}
	<section class="hero">
		<button
			class="cover-btn"
			title="Change cover"
			aria-label="Change cover"
			disabled={uploading}
			onclick={() => fileInput?.click()}
		>
			<span class="vinyl"><Vinyl art={cover} spinning={playingThis && player.playing} /></span>
			<span class="cover">
				{#if cover}
					<img src={cover} alt="" />
				{:else}
					<Icon name="music" size={48} />
				{/if}
				<span class="cover-hint">
					<Icon name="image" size={20} />
					{uploading ? 'Uploading…' : 'Change cover'}
				</span>
			</span>
		</button>
		<input
			bind:this={fileInput}
			type="file"
			accept="image/jpeg,image/png,image/webp"
			hidden
			onchange={onCoverPicked}
		/>

		<div class="info">
			<p class="eyebrow">Playlist</p>
			<h1>{playlist.name}</h1>
			{#if playlist.description}<p class="desc">{playlist.description}</p>{/if}
			<p class="meta">{tracks.length} {tracks.length === 1 ? 'song' : 'songs'} · {total}</p>

			<div class="actions">
				<button
					class="icon-btn big"
					aria-label={playingThis && player.playing ? 'Pause' : 'Play'}
					disabled={!tracks.length}
					onclick={playOrPause}
				>
					<Icon name={playingThis && player.playing ? 'pause' : 'play'} />
				</button>
				<button
					class="icon-btn"
					aria-label="Shuffle play"
					title="Shuffle play"
					aria-pressed={playingThis && player.shuffle}
					disabled={!tracks.length}
					onclick={shufflePlay}
				>
					<Icon name="shuffle" size={18} />
				</button>
				<button
					class="icon-btn"
					aria-label={playlist.pinned ? 'Unpin' : 'Pin'}
					aria-pressed={playlist.pinned}
					title={playlist.pinned ? 'Unpin' : 'Pin to library'}
					onclick={pin}
				>
					<Icon name="pin" size={18} />
				</button>
				<DownloadButton
					kind="playlist"
					id={playlist.id}
					title={playlist.name}
					subtitle="{tracks.length} songs"
					{tracks}
					cover={playlist.coverUrl}
				/>
				<button
					class="icon-btn"
					aria-label="Add songs"
					title="Add songs from your library"
					aria-pressed={views.addSongsTo === playlist.id}
					onclick={() => (views.addSongsTo = views.addSongsTo === playlist.id ? null : playlist.id)}
				>
					<Icon name="plus" size={18} />
				</button>
				<button class="icon-btn" aria-label="Edit details" title="Edit details" onclick={() => (editing = true)}>
					<Icon name="edit" size={18} />
				</button>
				<button class="icon-btn" aria-label="Delete playlist" title="Delete playlist" onclick={remove}>
					<Icon name="trash" size={18} />
				</button>
			</div>
		</div>
	</section>

	{#if tracks.length === 0}
		<div class="state empty neu">
			<h2>No songs yet</h2>
			<p>Pick songs from your library to fill it up.</p>
			<button class="btn" onclick={() => (views.addSongsTo = playlist.id)}>
				<Icon name="plus" size={18} /> Add songs
			</button>
		</div>
	{:else}
		<TrackList {tracks} onplay={(i) => player.playQueue(tracks, i, { source })} onreorder={reorder}>
			{#snippet action(track)}
				<button
					class="icon-btn"
					aria-label="Remove {track.title} from this playlist"
					title="Remove from playlist"
					onclick={() =>
						playlists
							.removeTrack(playlist.id, track.id)
							.catch(() => toast.show("Couldn't remove the song"))}
				>
					<Icon name="minus" size={18} />
				</button>
			{/snippet}
		</TrackList>
	{/if}

	<PlaylistForm
		open={editing}
		title="Edit playlist"
		initial={{ name: playlist.name, description: playlist.description }}
		onclose={() => (editing = false)}
		onsave={async (values) => {
			await playlists.update(playlist.id, values);
		}}
	/>
{/if}

<style>
	.hero {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: clamp(1.5rem, 5vw, 3.5rem);
		align-items: center;
		padding-block: 1rem 2.5rem;
	}

	/* Cover as a sleeve with the record peeking out; click to change it. */
	.cover-btn {
		position: relative;
		width: clamp(180px, 28vw, 260px);
		aspect-ratio: 1;
		margin-right: clamp(2rem, 6vw, 4.5rem);
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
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
	.cover-hint {
		position: absolute;
		inset: auto 0 0 0;
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.4rem;
		padding: 0.6rem;
		font-size: 0.85rem;
		font-weight: 600;
		color: #fff;
		background: linear-gradient(transparent, rgba(0, 0, 0, 0.55));
		opacity: 0;
		transition: opacity 0.2s ease;
	}
	.cover-btn:hover .cover-hint,
	.cover-btn:focus-visible .cover-hint,
	.cover-btn:disabled .cover-hint {
		opacity: 1;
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
	.desc {
		color: var(--muted);
		max-width: 40rem;
		white-space: pre-line;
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
	.icon-btn:disabled {
		opacity: 0.45;
		cursor: default;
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

	@media (max-width: 640px) {
		.hero {
			grid-template-columns: 1fr;
			justify-items: center;
			text-align: center;
			padding-top: 3.75rem; /* about a button's height more room under the top bar */
		}
		/* The cover itself is centred; its record just peeks out to the right. */
		.cover-btn {
			margin-right: 0;
		}
		/* Seven buttons: a little smaller so they fit on one row. */
		.actions {
			gap: 0.6rem;
		}
		.actions .icon-btn {
			width: 2.5rem;
			height: 2.5rem;
		}
		.actions .icon-btn.big {
			width: 3.4rem;
			height: 3.4rem;
		}
		.info {
			justify-items: center;
		}
		.actions {
			justify-content: center;
		}
	}
</style>
