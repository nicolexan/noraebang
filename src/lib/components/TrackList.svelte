<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { formatTime } from '#lib/format.ts';
	import { player } from '#lib/player.svelte.ts';
	import type { Track } from '#lib/types.ts';
	import { editor } from '#lib/ui.svelte.ts';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import Marquee from './Marquee.svelte';

	let {
		tracks,
		onplay,
		action,
		onreorder
	}: {
		tracks: Track[];
		/** Called with the index of the clicked row. */
		onplay: (index: number) => void;
		/** Optional per-row button (e.g. add to / remove from playlist). */
		action?: Snippet<[Track]>;
		/** If given, rows get a drag handle; called with (from, to) indexes when a row is dropped. */
		onreorder?: (from: number, to: number) => void;
	} = $props();

	// ------------------------------------------------------------ drag to reorder
	// Pointer events cover mouse and touch alike. The dragged row follows the pointer while the
	// rows it passes slide out of the way; nothing is saved until the row is dropped.
	const EDGE = 90; // px from the top/bottom of the window where dragging auto-scrolls
	const PLAYER_BAR = 110; // the fixed player bar covers the bottom of the window

	// Long titles scroll while their row is hovered.
	let hoveredId = $state<string | null>(null);

	let drag = $state<{ from: number; to: number; dy: number; size: number } | null>(null);
	let list = $state<HTMLOListElement>();
	const rows: HTMLLIElement[] = [];
	const handles: HTMLButtonElement[] = [];
	let centers: number[] = [];
	let startPageY = 0;
	let pointerY = 0;
	let frame = 0;

	function startDrag(e: PointerEvent, i: number) {
		if (e.button !== 0 || !list) return;
		e.preventDefault();
		try {
			(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		} catch {
			/* pointer already gone; the drag still works while it's over the handle */
		}
		const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
		centers = rows.slice(0, tracks.length).map((r) => {
			const b = r.getBoundingClientRect();
			return b.top + scrollY + b.height / 2;
		});
		startPageY = e.clientY + scrollY;
		pointerY = e.clientY;
		drag = { from: i, to: i, dy: 0, size: rows[i].getBoundingClientRect().height + gap };
		frame = requestAnimationFrame(autoScroll);
	}

	function recalc() {
		if (!drag) return;
		const dy = pointerY + scrollY - startPageY;
		const center = centers[drag.from] + dy;
		let to = 0;
		for (let j = 0; j < centers.length; j++) if (j !== drag.from && centers[j] < center) to++;
		drag.dy = dy;
		drag.to = to;
	}

	function autoScroll() {
		if (!drag) return;
		const bottom = innerHeight - PLAYER_BAR;
		let speed = 0;
		if (pointerY < EDGE) speed = -Math.ceil((EDGE - pointerY) / 5);
		else if (pointerY > bottom - EDGE) speed = Math.ceil((pointerY - (bottom - EDGE)) / 5);
		if (speed) {
			scrollBy(0, speed);
			recalc();
		}
		frame = requestAnimationFrame(autoScroll);
	}

	function moveDrag(e: PointerEvent) {
		if (!drag) return;
		pointerY = e.clientY;
		recalc();
	}

	function endDrag(commit: boolean) {
		if (!drag) return;
		cancelAnimationFrame(frame);
		const { from, to } = drag;
		drag = null;
		if (commit && to !== from) onreorder?.(from, to);
	}

	/** Keyboard: with a handle focused, arrow keys move the song up/down one place. */
	async function keyMove(e: KeyboardEvent, i: number) {
		const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1;
		if (to < 0 || to >= tracks.length) return;
		e.preventDefault();
		onreorder?.(i, to);
		await tick();
		handles[to]?.focus();
	}

	/** How far row i is shifted while dragging. */
	function offset(i: number): number {
		if (!drag) return 0;
		const { from, to, size, dy } = drag;
		if (i === from) return dy;
		if (from < to && i > from && i <= to) return -size;
		if (to < from && i >= to && i < from) return size;
		return 0;
	}
</script>

<ol class="tracks" class:sorting={drag} bind:this={list}>
	{#each tracks as track, i (track.id)}
		{@const active = player.current?.id === track.id}
		<li
			class:active
			class:dragging={drag?.from === i}
			bind:this={rows[i]}
			style:transform={drag ? `translateY(${offset(i)}px)` : undefined}
			onmouseenter={() => (hoveredId = track.id)}
			onmouseleave={() => (hoveredId = null)}
		>
			{#if onreorder}
				<button
					class="grip"
					title="Drag to reorder"
					aria-label="Move {track.title}. Use the up and down arrow keys to reorder."
					bind:this={handles[i]}
					onpointerdown={(e) => startDrag(e, i)}
					onpointermove={moveDrag}
					onpointerup={() => endDrag(true)}
					onpointercancel={() => endDrag(false)}
					onkeydown={(e) => keyMove(e, i)}
				>
					<Icon name="grip" size={18} />
				</button>
			{/if}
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
					<span class="title"><Marquee text={track.title} hovering={hoveredId === track.id && !drag} /></span>
					<span class="artist">{track.artist}</span>
				</span>
				<span class="album">{track.album}</span>
				<span class="genre">{track.genre}</span>
				<span class="dur">{formatTime(track.durationSec)}</span>
			</button>
			<button
				class="edit"
				aria-label="Edit details of {track.title}"
				title="Edit details"
				onclick={() => editor.editTrack(track.id)}
			>
				<Icon name="edit" size={16} />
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

	/* Drag to reorder. Rows only animate while a drag is in progress, so dropping (which
	   re-renders the list in its new order) doesn't animate rows away from their new spot. */
	.grip {
		flex: none;
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2.75rem;
		margin-left: 0.4rem;
		margin-right: -0.6rem;
		padding: 0;
		border: 0;
		border-radius: 10px;
		background: none;
		color: var(--muted);
		cursor: grab;
		touch-action: none; /* let a finger drag the row instead of scrolling the page */
		opacity: 0.55;
	}
	li:hover .grip,
	.grip:focus-visible {
		opacity: 1;
	}
	.grip:hover {
		color: var(--accent);
	}
	.sorting {
		user-select: none;
		cursor: grabbing;
	}
	.sorting .grip {
		cursor: grabbing;
	}
	.sorting li {
		transition:
			transform 0.18s ease,
			box-shadow 0.15s ease;
	}
	.sorting li.dragging {
		position: relative;
		z-index: 2;
		transition: box-shadow 0.15s ease;
		background: var(--bg);
		box-shadow: var(--raise);
	}
	.sorting li.dragging .grip {
		color: var(--accent);
		opacity: 1;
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
	/* Edit details: faint until the row is hovered (still reachable on touch screens). */
	.edit {
		flex: none;
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		margin-left: -0.5rem;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--muted);
		cursor: pointer;
		opacity: 0.35;
		transition: opacity 0.15s ease;
	}
	li:hover .edit,
	.edit:focus-visible {
		opacity: 1;
	}
	.edit:hover {
		color: var(--accent);
	}
	li:not(:has(.action)) .edit {
		margin-right: 0.75rem;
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
