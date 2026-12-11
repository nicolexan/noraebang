<script lang="ts">
	import { player } from '#lib/player.svelte.ts';
	import { views } from '#lib/ui.svelte.ts';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import Marquee from './Marquee.svelte';
	import Seek from './Seek.svelte';
	import Transport from './Transport.svelte';
	import Volume from './Volume.svelte';

	const t = $derived(player.current);
	const idle = $derived(t === null);
	let nowHovered = $state(false); // hovering the song area pauses its scrolling title

	// Let other fixed panels (the queue) know how tall the bar is, so they can sit above it.
	let height = $state(0);
	$effect(() => {
		document.documentElement.style.setProperty('--player-h', `${height}px`);
	});
</script>

<section
	class="bar neu"
	class:idle
	class:side-open={views.sidePanel}
	aria-label="Player"
	bind:clientHeight={height}
>
	<button
		class="now"
		disabled={idle}
		title={idle ? undefined : 'Open Now Playing'}
		onclick={() => (views.nowPlaying = true)}
		onmouseenter={() => (nowHovered = true)}
		onmouseleave={() => (nowHovered = false)}
	>
		<Cover src={t?.artUrl} size={52} />
		<span class="meta">
			<span class="title">
				<Marquee text={t?.title ?? 'Nothing playing'} auto={!!t} hovering={nowHovered} />
			</span>
			{#if t}
				<span class="artist">{player.error ?? t.artist}</span>
			{/if}
		</span>
	</button>

	<div class="center">
		<Transport />
		<Seek />
	</div>

	<div class="extras">
		<button
			class="icon-btn"
			aria-label="Queue"
			title="Queue"
			aria-pressed={views.queue}
			onclick={() => (views.queue = !views.queue)}
		>
			<Icon name="queue" size={18} />
		</button>
		<Volume />
		<button
			class="icon-btn"
			aria-label="Full-screen Now Playing"
			title="Now Playing"
			disabled={idle}
			onclick={() => (views.nowPlaying = true)}
		>
			<Icon name="expand" size={17} />
		</button>
	</div>
</section>

<style>
	.bar {
		position: fixed;
		left: 50%;
		bottom: max(1rem, env(safe-area-inset-bottom));
		translate: -50% 0;
		width: min(1080px, 100% - 2rem);
		z-index: 10;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr) minmax(0, 1fr);
		align-items: center;
		gap: 1.5rem;
		padding: 0.9rem 1.4rem;
		border-radius: 24px;
		container-type: inline-size;
		transition: width 0.2s ease;
	}
	/* A side panel (queue / add songs) runs full height on the right on wide screens. The bar
	   stays centred where it is and only narrows if it would otherwise run into the panel. */
	@media (min-width: 1280px) {
		.bar.side-open {
			width: min(1080px, 100% - 2rem, 2 * (50vw - var(--side-w) - 2rem));
		}
	}
	/* Narrow bar (e.g. next to the queue): drop the volume slider, keep the mute button. */
	@container (max-width: 860px) {
		.extras :global(.volume) {
			width: auto;
		}
		.extras :global(.volume .slider) {
			display: none;
		}
	}
	.now {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		min-width: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.now:disabled {
		cursor: default;
	}
	.meta {
		display: grid;
		min-width: 0;
	}
	.title,
	.artist {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.title {
		font-weight: 600;
	}
	.now:not(:disabled):hover .title {
		color: var(--accent);
	}
	.artist {
		color: var(--muted);
		font-size: 0.9rem;
	}
	.idle .title {
		color: var(--muted);
	}
	.center {
		display: grid;
		gap: 0.35rem;
	}
	.extras {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 0.6rem;
	}
	.extras > .icon-btn {
		flex: none;
		width: 2.1rem;
		height: 2.1rem;
		color: var(--muted);
	}
	.extras > .icon-btn:hover,
	.extras > .icon-btn[aria-pressed='true'] {
		color: var(--accent);
	}
	.extras > .icon-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}

	/* Medium screens: drop the volume slider (the speaker button still mutes). */
	@media (max-width: 960px) {
		.bar {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr) auto;
		}
		.extras :global(.volume) {
			width: auto;
		}
		.extras :global(.volume .slider) {
			display: none;
		}
	}

	/* Phones: compact two-row bar. Tapping the song opens Now Playing (with the queue). */
	@media (max-width: 640px) {
		.bar {
			grid-template-columns: 1fr;
			gap: 0.6rem;
			padding: 0.75rem 1rem;
		}
		.now {
			padding-right: 9rem; /* room for the controls overlaid on the right */
		}
		.center :global(.controls) {
			position: absolute;
			top: 0.75rem;
			right: 1rem;
		}
		.extras {
			display: none;
		}
	}
</style>
