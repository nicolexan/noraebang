<script lang="ts">
	// Shuffle · previous · play/pause · next · repeat. Used by the player bar and (larger) Now Playing.
	import { player } from '#lib/player.svelte.ts';
	import Icon from './Icon.svelte';

	let { big = false }: { big?: boolean } = $props();

	const idle = $derived(player.current === null);
	// When idle, play/shuffle start whatever list is on screen (library view or playlist).
	const canStart = $derived(player.context.tracks.length > 0);
	const REPEAT_LABEL = { off: 'Repeat off', all: 'Repeating this list', one: 'Repeating this song' };
</script>

<div class="controls" class:big>
	<button
		class="icon-btn small"
		aria-label="Shuffle"
		title={idle ? 'Shuffle play' : player.shuffle ? 'Shuffle on' : 'Shuffle off'}
		aria-pressed={!idle && player.shuffle}
		disabled={idle && !canStart}
		onclick={() => (idle ? player.playContext(true) : player.toggleShuffle())}
	>
		<Icon name="shuffle" size={big ? 18 : 16} />
	</button>
	<button class="icon-btn prev" aria-label="Previous" disabled={idle} onclick={() => player.prev()}>
		<Icon name="prev" size={big ? 22 : 18} />
	</button>
	<button
		class="icon-btn play"
		class:busy={player.buffering}
		aria-label={player.playing ? 'Pause' : 'Play'}
		disabled={idle && !canStart}
		onclick={() => (idle ? player.playContext(false) : player.toggle())}
	>
		<Icon name={player.playing ? 'pause' : 'play'} size={big ? 28 : 22} />
	</button>
	<button class="icon-btn" aria-label="Next" disabled={!player.hasNext} onclick={() => player.next()}>
		<Icon name="next" size={big ? 22 : 18} />
	</button>
	<button
		class="icon-btn small repeat"
		aria-label="Repeat"
		title={REPEAT_LABEL[player.repeat]}
		aria-pressed={player.repeat !== 'off'}
		onclick={() => player.cycleRepeat()}
	>
		<Icon name={player.repeat === 'one' ? 'repeat-one' : 'repeat'} size={big ? 18 : 16} />
	</button>
</div>

<style>
	.controls {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 1rem;
	}
	.icon-btn {
		width: 2.5rem;
		height: 2.5rem;
	}
	.play {
		width: 3.1rem;
		height: 3.1rem;
	}
	.small {
		width: 2.1rem;
		height: 2.1rem;
		color: var(--muted);
	}
	.big {
		/* five buttons (17rem) and the page's margins: tighten the gaps on narrow phones */
		gap: clamp(0.4rem, (100vw - 20.5rem) / 4, 1.5rem);
	}
	.big .icon-btn {
		width: 3.4rem;
		height: 3.4rem;
	}
	.big .play {
		width: 4.6rem;
		height: 4.6rem;
	}
	.big .small {
		width: 2.8rem;
		height: 2.8rem;
	}
	[aria-pressed='true'] {
		color: var(--accent);
	}
	.icon-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.busy {
		animation: pulse 1.2s ease-in-out infinite;
	}
	@keyframes pulse {
		50% {
			opacity: 0.55;
		}
	}
	/* Phones (bar only): previous stays on the lock screen / headphones. */
	@media (max-width: 640px) {
		.controls:not(.big) {
			gap: 0.5rem;
		}
		.controls:not(.big) .prev {
			display: none;
		}
	}
</style>
