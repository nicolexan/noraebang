<script lang="ts">
	// Side panel listing what's playing now and what comes next (opened from the player bar).
	import { fly } from 'svelte/transition';
	import { formatTime } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';
	import { describeSource } from '#lib/sources.ts';
	import { views } from '#lib/ui.svelte.ts';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';

	const SHOW_MAX = 150; // long queues: render the first ones, mention the rest

	const from = $derived(describeSource(player.source));
	const upcoming = $derived(player.queue.slice(player.index + 1));
	const shown = $derived(upcoming.slice(0, SHOW_MAX));
</script>

{#if views.queue}
	<aside
		class="panel neu"
		class:over-now-playing={views.nowPlaying}
		aria-label="Queue"
		transition:fly={{ x: 40, duration: 180 }}
	>
		<header>
			<h2>Queue</h2>
			<button class="icon-btn" aria-label="Close queue" title="Close" onclick={() => (views.queue = false)}>
				<Icon name="close" size={18} />
			</button>
		</header>

		<div class="scroll">
			{#if player.current}
				<h3>Now playing</h3>
				<div class="row current">
					<Cover src={player.current.artUrl} size={44} />
					<span class="text">
						<span class="title">{player.current.title}</span>
						<span class="artist">{player.current.artist}</span>
					</span>
				</div>

				<h3>
					Next from: {#if from}<a href={from.href} onclick={() => (views.nowPlaying = false)}>{from.label}</a
						>{:else}your queue{/if}
					{#if player.shuffle}<span class="tag">shuffled</span>{/if}
				</h3>
				{#if upcoming.length === 0}
					<p class="empty">That's the last song.</p>
				{:else}
					<ol>
						{#each shown as track, i (track.id)}
							<li class="row">
								<button class="play" onclick={() => player.playAt(player.index + 1 + i)} title="Play now">
									<Cover src={track.artUrl} size={44} />
									<span class="text">
										<span class="title">{track.title}</span>
										<span class="artist">{track.artist}</span>
									</span>
									<span class="dur">{formatTime(track.durationSec)}</span>
								</button>
								<button
									class="icon-btn remove"
									aria-label="Remove {track.title} from the queue"
									title="Remove from queue"
									onclick={() => player.removeAt(player.index + 1 + i)}
								>
									<Icon name="close" size={14} />
								</button>
							</li>
						{/each}
					</ol>
					{#if upcoming.length > SHOW_MAX}
						<p class="empty">…and {upcoming.length - SHOW_MAX} more</p>
					{/if}
				{/if}
			{:else}
				<p class="empty">Nothing is playing. Press play on a song, album or playlist.</p>
			{/if}
		</div>
	</aside>
{/if}

<style>
	.panel {
		position: fixed;
		z-index: 40;
		top: 1rem;
		right: 1rem;
		bottom: calc(var(--player-h, 6rem) + 2rem);
		width: min(360px, 100% - 2rem);
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		border-radius: 24px;
		overflow: hidden;
	}
	/* Over Now Playing the player bar is hidden, so use the full height. */
	.panel.over-now-playing {
		bottom: 1rem;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1.1rem 1.1rem 0.5rem 1.4rem;
	}
	h2 {
		font-size: 1.6rem;
	}
	header .icon-btn {
		width: 2.2rem;
		height: 2.2rem;
	}
	.scroll {
		overflow-y: auto;
		padding: 0 0.75rem 1rem;
		scrollbar-width: thin;
	}
	h3 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem;
		margin: 1rem 0.6rem 0.5rem;
		font-family: inherit;
		font-size: 0.95rem;
		font-weight: 700;
	}
	h3 a {
		color: inherit;
	}
	h3 a:hover {
		color: var(--accent);
	}
	.tag {
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--muted);
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.2rem;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-radius: 14px;
	}
	.row.current {
		padding: 0.45rem 0.6rem;
	}
	.row.current .title {
		color: var(--accent);
	}
	li.row:hover {
		box-shadow: var(--raise-sm);
	}
	.play {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.45rem 0.6rem;
		border: 0;
		border-radius: 14px;
		background: none;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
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
		font-size: 0.95rem;
	}
	.artist,
	.dur {
		color: var(--muted);
		font-size: 0.85rem;
	}
	.dur {
		font-variant-numeric: tabular-nums;
	}
	.remove {
		flex: none;
		width: 1.9rem;
		height: 1.9rem;
		margin-right: 0.4rem;
		color: var(--muted);
		opacity: 0;
	}
	li.row:hover .remove,
	.remove:focus-visible {
		opacity: 1;
	}
	.remove:hover {
		color: var(--accent);
	}
	@media (hover: none) {
		.remove {
			opacity: 0.7;
		}
	}
	.empty {
		margin: 0.5rem 0.6rem;
		color: var(--muted);
		font-size: 0.9rem;
	}
</style>
