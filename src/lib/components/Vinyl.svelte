<script lang="ts">
	// The record: black grooves, the album art as its centre label, a still sheen and a spindle.
	// Fills its parent's width; used on the turntable (spinning) and peeking out of sleeves.
	let {
		art,
		spinning = false,
		spindle = true
	}: { art?: string; spinning?: boolean; spindle?: boolean } = $props();

	let failed = $state(false);
	$effect(() => {
		void art;
		failed = false;
	});
</script>

<span class="vinyl" aria-hidden="true">
	<span class="disc" class:spinning>
		<span class="label">
			{#if art && !failed}<img src={art} alt="" loading="lazy" onerror={() => (failed = true)} />{/if}
		</span>
	</span>
	<span class="sheen"></span>
	{#if spindle}<span class="spindle"></span>{/if}
</span>

<style>
	/* Sized in cqw (percent of the record's own width) so it looks the same at any size. */
	.vinyl {
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: 1;
		border-radius: 50%;
		container-type: inline-size;
	}
	.disc {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background:
			radial-gradient(circle, transparent 0 31%, #0b0b0c 31% 33%, transparent 33%),
			repeating-radial-gradient(circle, #151517 0 0.45cqw, #0d0d0e 0.45cqw 0.9cqw),
			#0d0d0e;
		box-shadow: inset 0 0 0 0.8cqw #000;
		/* One speed everywhere: the turntable and the records behind covers turn together. */
		animation: spin 10.8s linear infinite;
		animation-play-state: paused;
	}	/* Near-black theme: a slightly lighter rim, just enough to tell the record from the page. */
	:global([data-theme='dark']:not([data-paint])) .disc {
		box-shadow: inset 0 0 0 0.8cqw #232428;
	}

	.disc.spinning {
		animation-play-state: running;
	}
	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}
	/* The album art is the centre label, so it turns with the record. */
	.label {
		position: absolute;
		inset: 31%;
		border-radius: 50%;
		overflow: hidden;
		background: var(--accent);
		box-shadow: 0 0 0 0.5cqw rgba(0, 0, 0, 0.6);
	}
	.label img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* Light catching the grooves: stays still while the record turns underneath. */
	.sheen {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		pointer-events: none;
		background: conic-gradient(
			from 20deg,
			transparent 0deg,
			rgba(255, 255, 255, 0.09) 25deg,
			transparent 55deg,
			transparent 180deg,
			rgba(255, 255, 255, 0.07) 210deg,
			transparent 240deg
		);
		mask-image: radial-gradient(circle, transparent 0 31%, #000 33%);
	}
	.spindle {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 3.5cqw;
		aspect-ratio: 1;
		translate: -50% -50%;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #d9d9dc, #6c6c70 60%, #2c2c2f);
		box-shadow: 0 0.4cqw 0.8cqw rgba(0, 0, 0, 0.6);
	}
</style>
