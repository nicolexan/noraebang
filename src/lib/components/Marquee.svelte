<script lang="ts">
	// One line of text that loops sideways (title · gap · title …) when it's too long to fit.
	//  auto = true  (the song playing now): loops on its own, resting briefly each lap;
	//               hovering pauses it.
	//  auto = false (everything else): shows "…" until hovered, then loops while hovered.
	// `hovering` lets a parent (e.g. a whole queue row) decide what counts as hovering;
	// if it isn't given, hovering the text itself counts.
	let {
		text,
		auto = false,
		hovering = undefined
	}: { text: string; auto?: boolean; hovering?: boolean } = $props();

	const AUTO_SPEED = 32; // px per second, playing song
	const HOVER_SPEED = 32; // px per second, hovered titles
	const PAUSE = 1.4; // seconds the playing song rests at the start of each lap
	const GAP = 40; // px between the end of the title and its repeat

	let box = $state<HTMLSpanElement>();
	let first = $state<HTMLSpanElement>();
	let textWidth = $state(0);
	let boxWidth = $state(0);
	let ownHover = $state(false);

	function measure() {
		if (!box || !first) return;
		textWidth = first.getBoundingClientRect().width;
		boxWidth = box.clientWidth;
	}

	$effect(() => {
		void text;
		if (!box) return;
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(box);
		return () => ro.disconnect();
	});

	const hovered = $derived(hovering ?? ownHover);
	const fits = $derived(textWidth <= boxWidth + 1);
	const moving = $derived(!fits && (auto || hovered));
	const paused = $derived(auto && hovered);
	const lap = $derived(textWidth + GAP); // one full loop: the repeat lands where the title began
	// Auto rests for the first 15% of each lap, so the moving part is 85% of the duration.
	const duration = $derived(auto ? Math.max(lap / AUTO_SPEED / 0.85, PAUSE / 0.15) : lap / HOVER_SPEED);
</script>

<span
	class="marquee"
	class:moving
	class:paused
	class:auto
	title={fits ? undefined : text}
	bind:this={box}
	onmouseenter={() => (ownHover = true)}
	onmouseleave={() => (ownHover = false)}
	role="presentation"
>
	<span class="track" style:--lap="-{lap}px" style:--dur="{duration}s" style:--gap="{GAP}px">
		<span class="copy" bind:this={first}>{text}</span>
		{#if moving}<span class="copy repeat" aria-hidden="true">{text}</span>{/if}
	</span>
</span>

<style>
	.marquee {
		display: block;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.track,
	.copy {
		display: inline;
	}
	/* While looping: no "…", a soft fade on the right edge, the title followed by a repeat. */
	.moving {
		text-overflow: clip;
		mask-image: linear-gradient(to right, #000 calc(100% - 1rem), transparent);
	}
	.moving .track {
		display: inline-flex;
		gap: var(--gap);
		animation: loop var(--dur) linear infinite;
	}
	.moving .copy {
		display: inline-block;
		flex: none;
	}
	/* The playing song rests briefly at the start of each lap, then glides round. */
	.moving.auto .track {
		animation-name: loop-rest;
		animation-timing-function: ease-in-out;
	}
	.paused .track {
		animation-play-state: paused;
	}
	@keyframes loop {
		to {
			translate: var(--lap);
		}
	}
	@keyframes loop-rest {
		0%,
		15% {
			translate: 0;
		}
		100% {
			translate: var(--lap);
		}
	}
</style>
