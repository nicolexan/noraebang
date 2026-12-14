<script lang="ts">
	// The button row on an album or playlist page: the page's own buttons (pin, add, download…)
	// on the left, shuffle and a big Play on the right, within thumb's reach.
	import type { Snippet } from 'svelte';
	import { player } from '#lib/player.svelte.ts';
	import type { Track } from '#lib/types.ts';
	import Icon from './Icon.svelte';

	let { source, tracks, children }: { source: string; tracks: Track[]; children: Snippet } = $props();

	const playing = $derived(player.isPlayingFrom(source) && player.playing);
	const shuffled = $derived(player.isShuffled(source));
</script>

<div class="actions">
	<div class="side">{@render children()}</div>
	<div class="side">
		<button
			class="icon-btn"
			aria-label="Shuffle"
			title={shuffled ? 'Shuffle on' : 'Shuffle off'}
			aria-pressed={shuffled}
			disabled={!tracks.length}
			onclick={() => player.toggleShuffleOf(source)}
		>
			<Icon name="shuffle" size={18} />
		</button>
		<button
			class="icon-btn play"
			aria-label={playing ? 'Pause' : 'Play'}
			title={playing ? 'Pause' : 'Play'}
			disabled={!tracks.length}
			onclick={() => player.playOrPause(tracks, source)}
		>
			<Icon name={playing ? 'pause' : 'play'} size={26} />
		</button>
	</div>
</div>

<style>
	.actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.9rem;
		width: 100%;
		margin-top: 0.75rem;
	}
	.side {
		display: flex;
		align-items: center;
		gap: 0.9rem;
	}
	/* :global also covers the buttons the page and DownloadButton put in here. */
	.actions :global(.icon-btn) {
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
	}
	.actions :global(.icon-btn[aria-pressed='true']) {
		color: var(--accent);
	}
	.actions :global(.icon-btn:disabled) {
		opacity: 0.45;
		cursor: default;
	}
	.actions .icon-btn.play {
		width: 4rem;
		height: 4rem;
		background: var(--accent);
		color: #1f1f1e; /* dark on the accent reads well in both light and dark mode */
	}
	@media (max-width: 640px) {
		.side {
			gap: 0.5rem;
		}
		.actions :global(.icon-btn) {
			width: 2.6rem;
			height: 2.6rem;
		}
	}
</style>
