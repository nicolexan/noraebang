<script lang="ts">
	// Edit a song's details, or an album's (album, album artist, genre, year for all its songs).
	// Saving closes the form at once; the files are rewritten in the background (see edits).
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { albumIdOf, albums } from '#lib/albums.svelte.ts';
	import { applyChanges, edits, type TrackChanges } from '#lib/edits.svelte.ts';
	import { library } from '#lib/library.svelte.ts';
	import type { Track } from '#lib/types.ts';
	import { resizeCover } from '#lib/image.ts';
	import { editor } from '#lib/ui.svelte.ts';
	import Icon from './Icon.svelte';
	import Modal from './Modal.svelte';

	type Field = 'title' | 'artist' | 'album' | 'albumArtist' | 'genre' | 'year' | 'trackNo' | 'discNo';
	const NUMBERS: Partial<Record<Field, [number, number, string]>> = {
		year: [1, 9999, 'Year'],
		trackNo: [1, 999, 'Track number'],
		discNo: [1, 99, 'Disc number']
	};

	const target = $derived(editor.target);
	const track = $derived(
		target?.kind === 'track' ? library.tracks.find((t) => t.id === target.id) : undefined
	);
	const album = $derived(target?.kind === 'album' ? albums.get(target.id) : undefined);
	const open = $derived(!!track || !!album);

	// Form values as text, and what they started as (only changed fields are saved).
	let values = $state<Record<string, string>>({});
	let initial: Record<string, string> = {};
	let error = $state<string | null>(null);

	// A new album cover: square-cropped and shrunk here, uploaded when the form is saved.
	const COVER_PX = 800;
	let coverBlob = $state<Blob | null>(null);
	let coverPreview = $state<string | null>(null);
	let coverBusy = $state(false);
	let fileInput = $state<HTMLInputElement>();

	function clearCover() {
		if (coverPreview) URL.revokeObjectURL(coverPreview);
		coverBlob = null;
		coverPreview = null;
	}

	async function pickCover(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = ''; // choosing the same file again still fires
		if (!file) return;
		coverBusy = true;
		error = null;
		try {
			const blob = await resizeCover(file, COVER_PX);
			clearCover();
			coverBlob = blob;
			coverPreview = URL.createObjectURL(blob);
		} catch (err) {
			error = (err as Error).message;
		} finally {
			coverBusy = false;
		}
	}

	const text = (v: unknown) => (v === undefined || v === null ? '' : String(v));
	/** The value every song shares, or '' if they differ. */
	function shared(tracks: Track[], field: keyof Track) {
		const first = text(tracks[0]?.[field]);
		return tracks.every((t) => text(t[field]) === first) ? first : '';
	}
	let mixed = $state<Partial<Record<Field, boolean>>>({});

	// Fill the form each time it opens (not when the song changes underneath it).
	let openedFor = '';
	$effect(() => {
		const key = target ? `${target.kind}:${target.id}` : '';
		if (key === openedFor) return;
		openedFor = key;
		error = null;
		clearCover();
		if (track) {
			initial = {
				title: track.title,
				artist: track.artist,
				album: track.album,
				albumArtist: text(track.albumArtist),
				genre: track.genre,
				year: text(track.year),
				trackNo: text(track.trackNo),
				discNo: text(track.discNo)
			};
			mixed = {};
		} else if (album) {
			initial = {
				album: album.title,
				albumArtist: album.artist,
				genre: shared(album.tracks, 'genre'),
				year: shared(album.tracks, 'year')
			};
			mixed = {
				genre: initial.genre === '' && album.tracks.some((t) => t.genre),
				year: initial.year === '' && album.tracks.some((t) => t.year)
			};
		}
		values = { ...initial };
	});

	// Suggestions from the rest of the library, so spellings stay consistent.
	const unique = (list: (string | undefined)[]) =>
		[...new Set(list.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b));
	const artistOptions = $derived(
		open ? unique(library.tracks.flatMap((t) => [t.artist, t.albumArtist])) : []
	);
	const albumOptions = $derived(open ? unique(library.tracks.map((t) => t.album)) : []);
	const genreOptions = $derived(open ? unique(library.tracks.map((t) => t.genre)) : []);

	/** The changed fields, parsed; throws a readable message if something's invalid. */
	function changes(): TrackChanges {
		const out: Record<string, string | number | null> = {};
		for (const [field, value] of Object.entries(values)) {
			const v = value.trim();
			if (v === initial[field].trim()) continue;
			const range = NUMBERS[field as Field];
			if (range) {
				const [low, high, label] = range;
				if (v === '') out[field] = null;
				else if (!/^\d+$/.test(v) || +v < low || +v > high)
					throw new Error(`${label} must be a whole number from ${low} to ${high}.`);
				else out[field] = +v;
			} else {
				out[field] = v || null;
			}
		}
		if (out.title === null) throw new Error('A song needs a title.');
		if (album && out.album === null) throw new Error('An album needs a title.');
		return out as TrackChanges;
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		let picked: TrackChanges;
		try {
			picked = changes();
		} catch (err) {
			error = (err as Error).message;
			return;
		}
		if (track) {
			edits.save([{ track, changes: picked }]);
		} else if (album) {
			const { albumArtist, ...rest } = picked;
			const before = album.artist;
			const batch = album.tracks.map((t) => {
				const c: TrackChanges = { ...rest };
				if (albumArtist !== undefined) {
					c.albumArtist = albumArtist;
					// Songs credited to the old album artist follow the rename.
					if (t.artist === before) c.artist = albumArtist;
				}
				return { track: t, changes: c };
			});
			// Renaming the album changes its address: follow it if we're looking at it.
			const first = batch[0];
			const newId = first ? albumIdOf(applyChanges(first.track, first.changes)) : null;
			const here = page.url.pathname === `/app/albums/${album.id}`;
			edits.save(batch, coverBlob ?? undefined);
			if (here && newId && newId !== album.id) void goto(`/app/albums/${newId}`, { replaceState: true });
		}
		editor.close();
	}
</script>

<Modal {open} wide={!!track} title={album ? 'Edit album' : 'Edit song'} onclose={() => editor.close()}>
	<form class="form" class:song={!!track} onsubmit={submit} novalidate>
		{#if track}
			<label class="field full">
				<span>Title</span>
				<input bind:value={values.title} maxlength="200" required />
			</label>
			<label class="field">
				<span>Artist</span>
				<input bind:value={values.artist} maxlength="200" list="edit-artists" />
			</label>
			<label class="field">
				<span>Album artist</span>
				<input
					bind:value={values.albumArtist}
					maxlength="200"
					list="edit-artists"
					placeholder="Same as artist"
				/>
			</label>
			<label class="field full">
				<span>Album</span>
				<input bind:value={values.album} maxlength="200" list="edit-albums" />
			</label>
			<div class="numbers full">
				<label class="field">
					<span>Genre</span>
					<input bind:value={values.genre} maxlength="200" list="edit-genres" />
				</label>
				<label class="field">
					<span>Year</span>
					<input bind:value={values.year} inputmode="numeric" maxlength="4" />
				</label>
				<label class="field">
					<span>Track</span>
					<input bind:value={values.trackNo} inputmode="numeric" maxlength="3" />
				</label>
				<label class="field">
					<span>Disc</span>
					<input bind:value={values.discNo} inputmode="numeric" maxlength="2" />
				</label>
			</div>
		{:else if album}
			<div class="cover-row">
				<span class="thumb">
					{#if coverPreview ?? album.artUrl}
						<img src={coverPreview ?? album.artUrl} alt="" />
					{:else}
						<Icon name="disc" size={32} />
					{/if}
				</span>
				<div class="cover-actions">
					<div class="buttons">
						<button type="button" class="btn small" disabled={coverBusy} onclick={() => fileInput?.click()}>
							{coverBusy ? 'Preparing…' : coverPreview ? 'Choose another' : 'Change cover'}
						</button>
						{#if coverPreview}
							<button type="button" class="link" onclick={clearCover}>Keep the old one</button>
						{/if}
					</div>
					<p class="hint">A square image works best. JPEG, PNG or WebP.</p>
				</div>
				<input
					type="file"
					accept="image/jpeg,image/png,image/webp"
					hidden
					bind:this={fileInput}
					onchange={pickCover}
				/>
			</div>
			<label class="field">
				<span>Album</span>
				<input bind:value={values.album} maxlength="200" list="edit-albums" required />
			</label>
			<label class="field">
				<span>Album artist</span>
				<input bind:value={values.albumArtist} maxlength="200" list="edit-artists" />
			</label>
			<p class="hint">Renaming the album artist also updates songs credited to {album.artist}.</p>
			<div class="pair">
				<label class="field">
					<span>Genre</span>
					<input
						bind:value={values.genre}
						maxlength="200"
						list="edit-genres"
						placeholder={mixed.genre ? 'Mixed' : ''}
					/>
				</label>
				<label class="field">
					<span>Year</span>
					<input
						bind:value={values.year}
						inputmode="numeric"
						maxlength="4"
						placeholder={mixed.year ? 'Mixed' : ''}
					/>
				</label>
			</div>
		{/if}

		<datalist id="edit-artists">{#each artistOptions as o (o)}<option value={o}></option>{/each}</datalist>
		<datalist id="edit-albums">{#each albumOptions as o (o)}<option value={o}></option>{/each}</datalist>
		<datalist id="edit-genres">{#each genreOptions as o (o)}<option value={o}></option>{/each}</datalist>

		<p class="note">
			{#if album}
				Saves to all {album.tracks.length} {album.tracks.length === 1 ? 'song' : 'songs'}, inside the MP3 files too.
			{:else}
				Saves inside the MP3 file too, so the details stay right wherever it's played.
			{/if}
		</p>
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<div class="actions">
			<button type="button" class="btn" onclick={() => editor.close()}>Cancel</button>
			<button type="submit" class="btn primary">Save</button>
		</div>
	</form>
</Modal>

<style>
	.form {
		display: grid;
		gap: 1rem;
	}
	/* Song: two columns (title, album and the number row span both). */
	.form.song {
		grid-template-columns: 1fr 1fr;
	}
	.form.song > :not(.field):not(.numbers),
	.full {
		grid-column: 1 / -1;
	}
	.numbers {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 5rem 4.25rem 4.25rem;
		gap: 1rem;
	}
	.cover-row {
		display: flex;
		align-items: center;
		gap: 1rem;
	}
	.thumb {
		flex: none;
		display: grid;
		place-items: center;
		width: 88px;
		height: 88px;
		border-radius: 14px;
		overflow: hidden;
		background: var(--surface);
		color: var(--muted);
		box-shadow: var(--raise-sm);
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.cover-actions {
		display: grid;
		gap: 0.5rem;
		min-width: 0;
	}
	.cover-actions .hint {
		margin: 0;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
	}
	.btn.small {
		padding: 0.5rem 1rem;
		font-size: 0.88rem;
	}
	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: 0.85rem;
		text-decoration: underline;
		cursor: pointer;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 6.5rem;
		gap: 1rem;
	}
	@media (max-width: 560px) {
		.form.song {
			grid-template-columns: 1fr;
		}
		.numbers {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.numbers .field:first-child {
			grid-column: 1 / -1;
		}
	}
	.hint {
		margin-top: -0.55rem;
		color: var(--muted);
		font-size: 0.82rem;
	}
	.note {
		color: var(--muted);
		font-size: 0.85rem;
	}
	.actions {
		display: flex;
		justify-content: end;
		gap: 0.75rem;
	}
	.btn.primary {
		color: var(--accent);
	}
	.error {
		color: var(--danger);
		font-size: 0.9rem;
	}
</style>
