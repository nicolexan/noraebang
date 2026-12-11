<script lang="ts">
	// One line of text that scrolls sideways when it's too long to fit.
	//  auto = true  (the song playing now): scrolls on its own; hovering pauses it.
	//  auto = false (everything else): shows "…" until hovered, then scrolls while hovered.
	let { text, auto = false }: { text: string; auto?: boolean } = $props();

	const SPEED = 32; // px per second
	const PAUSE = 1.4; // seconds to rest at each end

	let box = $state<HTMLSpanElement>();
	let distance = $state(0);
	let hovered = $state(false);

	function measure() {
		if (!box) return;
		distance = Math.max(0, Math.ceil(box.scrollWidth - box.clientWidth));
	}

	$effect(() => {
		void text;
		if (!box) return;
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(box);
		return () => ro.disconnect();
	});

	const fits = $derived(distance <= 1);
	const moving = $derived(!fits && (auto || hovered));
	const paused = $derived(auto && hovered);
	// One direction; the animation alternates. The keyframes rest for 12% at each end, so the
	// moving part is 76% of the duration (plus the rests ≈ PAUSE at each turn).
	const duration = $derived(Math.max(distance / SPEED / 0.76, PAUSE / 0.24));
</script>

<span
	class="marquee"
	class:moving
	class:paused
	title={fits ? undefined : text}
	bind:this={box}
	onmouseenter={() => (hovered = true)}
	onmouseleave={() => (hovered = false)}
	role="presentation"
>
	<span class="inner" style:--shift="-{distance}px" style:--dur="{duration}s">{text}</span>
</span>

<style>
	.marquee {
		display: block;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.inner {
		display: inline;
	}
	/* While scrolling: no "…", a soft fade on the right edge, slide to the end and back. */
	.moving {
		text-overflow: clip;
		mask-image: linear-gradient(to right, #000 calc(100% - 1rem), transparent);
	}
	.moving .inner {
		display: inline-block;
		animation: slide var(--dur) ease-in-out infinite alternate;
	}
	.paused .inner {
		animation-play-state: paused;
	}
	@keyframes slide {
		0%,
		12% {
			translate: 0;
		}
		88%,
		100% {
			translate: var(--shift);
		}
	}
</style>
