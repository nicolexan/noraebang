<script lang="ts" module>
	import type { Track } from '#lib/types.ts';

	/** One album or playlist as a list row. */
	export type CollectionRow = {
		id: string;
		href: string;
		title: string;
		subtitle: string;
		cover?: string;
		/** Where the Library shows the album: the album's year, or a playlist's song count. */
		meta?: string;
		genre?: string;
		durationSec: number;
		/** Songs to play, and where they're "playing from" (album:<id> / playlist:<id>). */
		tracks: Track[];
		source: string;
		/** Albums: in edit mode, clicking the row opens the album's details form. */
		albumId?: string;
	};
</script>

<script lang="ts">
	// List view for the Albums and Playlists pages, styled like the Library's song rows: the
	// row opens the album/playlist, the round button plays it (or pauses it if it's playing).
	import { formatTime } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';
	import { editor } from '#lib/ui.svelte.ts';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import Marquee from './Marquee.svelte';

	let { rows }: { rows: CollectionRow[] } = $props();

	let hoveredId = $state<string | null>(null);

	function play(row: CollectionRow) {
		if (player.isPlayingFrom(row.source)) player.toggle();
		else if (row.tracks.length) player.playQueue(row.tracks, 0, { shuffle: false, source: row.source });
	}

	function open(e: MouseEvent, row: CollectionRow) {
		if (editor.mode && row.albumId) {
			e.preventDefault();
			editor.editAlbum(row.albumId);
		}
	}
</script>

<ol class="rows" class:editing={editor.mode}>
	{#each rows as row (row.id)}
		{@const current = player.isPlayingFrom(row.source)}
		<li
			class:current
			onmouseenter={() => (hoveredId = row.id)}
			onmouseleave={() => (hoveredId = null)}
		>
			<a class="row" href={row.href} onclick={(e) => open(e, row)}>
				<Cover src={row.cover} size={46} />
				<span class="main">
					<span class="title"><Marquee text={row.title} hovering={hoveredId === row.id} /></span>
					<span class="sub">{row.subtitle}</span>
				</span>
				<span class="meta">{row.meta ?? ''}</span>
				<span class="genre">{row.genre ?? ''}</span>
				<span class="dur">{formatTime(row.durationSec)}</span>
			</a>
			<span class="action">
				<button
					class="icon-btn"
					aria-label={current && player.playing ? `Pause ${row.title}` : `Play ${row.title}`}
					title={current && player.playing ? 'Pause' : 'Play'}
					disabled={!row.tracks.length}
					onclick={() => play(row)}
				>
					<Icon name={current && player.playing ? 'pause' : 'play'} size={16} />
				</button>
			</span>
		</li>
	{/each}
</ol>

<style>
	.rows {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: 18px;
		transition: box-shadow 0.15s ease;
	}
	li:hover {
		box-shadow: var(--raise-sm);
	}
	li.current {
		box-shadow: var(--raise);
	}
	.editing li:hover {
		outline: 2px dashed color-mix(in srgb, var(--accent) 65%, transparent);
		outline-offset: -2px;
	}
	.row {
		flex: 1;
		min-width: 0;
		display: grid;
		grid-template-columns: auto minmax(0, 2fr) minmax(0, 1.4fr) minmax(0, 0.8fr) 3.5rem;
		align-items: center;
		gap: 1rem;
		padding: 0.6rem 1rem;
		border-radius: 18px;
		color: var(--text);
		text-decoration: none;
	}
	.main {
		display: grid;
		min-width: 0;
	}
	.title,
	.sub,
	.meta,
	.genre {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.title {
		font-weight: 600;
	}
	.current .title {
		color: var(--accent);
	}
	.sub,
	.meta,
	.genre,
	.dur {
		color: var(--muted);
		font-size: 0.92rem;
	}
	.dur {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.action {
		padding-right: 0.75rem;
	}
	.action .icon-btn {
		width: 2.25rem;
		height: 2.25rem;
		color: var(--muted);
	}
	.action .icon-btn:hover,
	.current .action .icon-btn {
		color: var(--accent);
	}
	.action .icon-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}
	/* Phones: cover, name and length (like the Library's song rows). */
	@media (max-width: 720px) {
		.row {
			grid-template-columns: auto minmax(0, 1fr) 3.5rem;
			padding-inline: 0.6rem;
			gap: 0.75rem;
		}
		.meta,
		.genre {
			display: none;
		}
		.action {
			padding-right: 0.4rem;
		}
	}
</style>
