<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatTime } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';
	import type { Track } from '#lib/types.ts';
	import Cover from './Cover.svelte';

	let {
		tracks,
		onplay,
		action
	}: {
		tracks: Track[];
		/** Called with the index of the clicked row. */
		onplay: (index: number) => void;
		/** Optional per-row button (e.g. add to / remove from playlist). */
		action?: Snippet<[Track]>;
	} = $props();
</script>

<ol class="tracks">
	{#each tracks as track, i (track.id)}
		{@const active = player.current?.id === track.id}
		<li class:active>
			<button class="row" aria-current={active ? 'true' : undefined} onclick={() => onplay(i)}>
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
			{#if action}
				<span class="action">{@render action(track)}</span>
			{/if}
		</li>
	{/each}
</ol>

<style>
	.tracks {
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
	li.active {
		box-shadow: var(--raise);
	}
	.row {
		flex: 1;
		min-width: 0;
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
	}
	.action {
		padding-right: 0.75rem;
	}
	.action :global(.icon-btn) {
		width: 2.25rem;
		height: 2.25rem;
		color: var(--muted);
	}
	.action :global(.icon-btn:hover) {
		color: var(--accent);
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
			padding-inline: 0.6rem;
			gap: 0.75rem;
		}
		.album,
		.genre {
			display: none;
		}
		.action {
			padding-right: 0.4rem;
		}
	}
</style>
