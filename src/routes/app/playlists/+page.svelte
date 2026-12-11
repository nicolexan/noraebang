<script lang="ts">
	import { onMount } from 'svelte';
	import { flip } from 'svelte/animate';
	import { goto } from '$app/navigation';
	import { library } from '#lib/library.svelte.ts';
	import { playlists } from '#lib/playlists.svelte.ts';
	import type { Playlist } from '#lib/types.ts';
	import { toast } from '#lib/ui.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import PlaylistForm from '#lib/components/PlaylistForm.svelte';
	import Sleeve from '#lib/components/Sleeve.svelte';

	let creating = $state(false);

	const firstArt = (ids: string[]) =>
		ids.map((id) => library.tracks.find((t) => t.id === id)?.artUrl).find(Boolean);

	// Pinned playlists first, then the rest; each group in the order you dragged them into.
	const base = $derived([
		...playlists.all.filter((p) => p.pinned),
		...playlists.all.filter((p) => !p.pinned)
	]);

	// ------------------------------------------------------------ drag to arrange
	// Mouse: press and drag. Touch: press and hold, then drag (a quick swipe still scrolls).
	// The other cards slide out of the way as you go; the order is saved when you let go.
	// A card stays within its group (pinned or not).
	const HOLD_MS = 380; // touch: how long to hold before the card lifts
	const SLOP = 8; // px a pointer can wander before it counts as a move (or, on touch, a scroll)
	const EDGE = 80; // px from the top/bottom of the window where dragging scrolls the page

	type Drag = {
		id: string;
		pointerId: number;
		from: number; // index in the grid when the drag started
		min: number; // the slots its group (pinned / not pinned) occupies
		max: number;
		grabX: number; // where on the card it was grabbed
		grabY: number;
		x: number; // pointer, in viewport coordinates
		y: number;
		slots: { x: number; y: number; w: number; h: number }[]; // card positions within the grid
	};

	let grid = $state<HTMLDivElement>();
	let drag = $state<Drag | null>(null);
	let preview = $state<string[]>([]); // the order shown while dragging
	let pending: { id: string; pointerId: number; x: number; y: number; timer?: number } | null = null;
	let justDragged = false;
	let frame = 0;

	const shown = $derived.by((): Playlist[] => {
		if (!drag) return base;
		const byId = new Map(base.map((p) => [p.id, p]));
		return preview.map((id) => byId.get(id)).filter((p): p is Playlist => !!p);
	});

	function cells(): HTMLElement[] {
		return grid ? [...grid.querySelectorAll<HTMLElement>(':scope > .cell')] : [];
	}

	// The gesture is followed with window listeners (not pointer capture): while dragging, the
	// cards are re-ordered in the page, and moving an element can drop its pointer capture.
	function listen(on: boolean) {
		if (on) {
			window.addEventListener('pointermove', pointerMove);
			window.addEventListener('pointerup', pointerUp);
			window.addEventListener('pointercancel', pointerCancel);
		} else {
			window.removeEventListener('pointermove', pointerMove);
			window.removeEventListener('pointerup', pointerUp);
			window.removeEventListener('pointercancel', pointerCancel);
		}
	}

	function pointerDown(e: PointerEvent, id: string) {
		if (e.button !== 0 || drag || pending) return;
		pending = { id, pointerId: e.pointerId, x: e.clientX, y: e.clientY };
		listen(true);
		if (e.pointerType !== 'mouse') {
			const el = e.currentTarget as HTMLElement;
			pending.timer = window.setTimeout(() => {
				if (pending) begin(el, pending.x, pending.y);
			}, HOLD_MS);
		}
	}

	function pointerMove(e: PointerEvent) {
		if (drag) {
			if (e.pointerId !== drag.pointerId) return;
			drag.x = e.clientX;
			drag.y = e.clientY;
			retarget();
			return;
		}
		if (!pending || e.pointerId !== pending.pointerId) return;
		const moved = Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > SLOP;
		if (!moved) return;
		if (e.pointerType === 'mouse') {
			const el = cells().find((c) => c.dataset.id === pending!.id);
			if (el) begin(el, e.clientX, e.clientY);
		} else {
			cancelPending(); // moved before the hold finished: it's a scroll
			listen(false);
		}
	}

	function begin(el: HTMLElement, x: number, y: number) {
		if (!pending || !grid) return;
		const { id, pointerId } = pending;
		cancelPending();
		const from = base.findIndex((p) => p.id === id);
		if (from < 0) return listen(false);
		const pinnedCount = base.filter((p) => p.pinned).length;
		const [min, max] = base[from].pinned ? [0, pinnedCount - 1] : [pinnedCount, base.length - 1];
		const rect = el.getBoundingClientRect();
		const slots = cells().map((c) => ({ x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight }));
		preview = base.map((p) => p.id);
		drag = { id, pointerId, from, min, max, grabX: x - rect.left, grabY: y - rect.top, x, y, slots };
		navigator.vibrate?.(12);
		frame = requestAnimationFrame(autoScroll);
	}

	/** Move the dragged card to the slot nearest to where it's being held. */
	function retarget() {
		if (!drag || !grid) return;
		const g = grid.getBoundingClientRect();
		const cx = drag.x - g.left - drag.grabX + drag.slots[0].w / 2;
		const cy = drag.y - g.top - drag.grabY + drag.slots[0].h / 2;
		let best = 0;
		let bestDist = Infinity;
		drag.slots.forEach((s, i) => {
			if (i < drag!.min || i > drag!.max) return; // stay within its group
			const d = Math.hypot(s.x + s.w / 2 - cx, s.y + s.h / 2 - cy);
			if (d < bestDist) [best, bestDist] = [i, d];
		});
		const at = preview.indexOf(drag.id);
		if (at !== best) {
			const next = [...preview];
			next.splice(at, 1);
			next.splice(best, 0, drag.id);
			preview = next;
		}
	}

	/** Where the dragged card is drawn: under the pointer, relative to its current slot. */
	function offset(id: string): string | undefined {
		if (!drag || drag.id !== id || !grid) return undefined;
		const g = grid.getBoundingClientRect();
		const slot = drag.slots[preview.indexOf(id)];
		if (!slot) return undefined;
		const x = drag.x - g.left - drag.grabX - slot.x;
		const y = drag.y - g.top - drag.grabY - slot.y;
		return `${x}px ${y}px`;
	}

	function autoScroll() {
		if (!drag) return;
		const bottom = innerHeight - 140; // the player bar (and tab bar) cover the bottom
		let speed = 0;
		if (drag.y < EDGE) speed = -Math.ceil((EDGE - drag.y) / 6);
		else if (drag.y > bottom - EDGE) speed = Math.ceil((drag.y - (bottom - EDGE)) / 6);
		if (speed) {
			scrollBy(0, speed);
			retarget();
		}
		frame = requestAnimationFrame(autoScroll);
	}

	async function pointerUp(e: PointerEvent) {
		if (pending && e.pointerId === pending.pointerId) {
			cancelPending(); // a plain click/tap: let it open the playlist
			listen(false);
		}
		if (!drag || e.pointerId !== drag.pointerId) return;
		listen(false);
		const { id, from } = drag;
		const to = preview.indexOf(id);
		const ids = preview;
		drag = null;
		cancelAnimationFrame(frame);
		justDragged = true; // swallow the click that follows the drop
		setTimeout(() => (justDragged = false), 0);
		if (from === to) return;
		try {
			await playlists.setOrder(ids);
		} catch {
			toast.show("Couldn't save the new order");
		}
	}

	function cancelPending() {
		if (pending?.timer) clearTimeout(pending.timer);
		pending = null;
	}

	function pointerCancel() {
		cancelPending();
		listen(false);
		if (drag) {
			drag = null;
			cancelAnimationFrame(frame);
		}
	}

	// While a card is lifted, a finger moving shouldn't scroll the page.
	onMount(() => {
		const stopScroll = (e: TouchEvent) => {
			if (drag) e.preventDefault();
		};
		document.addEventListener('touchmove', stopScroll, { passive: false });
		return () => {
			document.removeEventListener('touchmove', stopScroll);
			listen(false);
			cancelPending();
			cancelAnimationFrame(frame);
		};
	});
</script>

<svelte:head>
	<title>Playlists · noraebang</title>
</svelte:head>

<section class="head">
	<h1 class="phone-hide">Playlists</h1>
	<button class="btn" onclick={() => (creating = true)}>
		<Icon name="plus" size={18} /> New playlist
	</button>
</section>

{#if !playlists.loaded && playlists.loading}
	<p class="state">Loading playlists…</p>
{:else if !playlists.loaded && playlists.error}
	<div class="state">
		<p>Couldn't load playlists. {playlists.error}</p>
		<button class="btn" onclick={() => playlists.load(true)}>
			<Icon name="refresh" size={18} /> Try again
		</button>
	</div>
{:else if playlists.items.length === 0}
	<div class="state empty neu">
		<h2>No playlists yet</h2>
		<p>Create one here, or use the ＋ button next to any song in your library.</p>
		<button class="btn" onclick={() => (creating = true)}>
			<Icon name="plus" size={18} /> New playlist
		</button>
	</div>
{:else}
	<!-- Pinned first, then the rest, each in your order: drag (on touch: press and hold) to move. -->
	<div class="grid" class:arranging={drag} bind:this={grid} role="list">
		{#each shown as p (p.id)}
			<div
				class="cell"
				class:dragging={drag?.id === p.id}
				style:translate={offset(p.id)}
				animate:flip={{ duration: drag?.id === p.id ? 0 : 220 }}
				data-id={p.id}
				onpointerdown={(e) => pointerDown(e, p.id)}
				onclickcapture={(e) => {
					if (justDragged) {
						e.preventDefault();
						e.stopPropagation();
					}
				}}
				oncontextmenu={(e) => e.preventDefault()}
				ondragstart={(e) => e.preventDefault()}
				role="listitem"
			>
				<Sleeve
					href="/app/playlists/{p.id}"
					title={p.name}
					subtitle="{p.trackIds.length} songs"
					cover={p.coverUrl ?? firstArt(p.trackIds)}
					pinned={p.pinned}
				/>
			</div>
		{/each}
	</div>

{/if}

<PlaylistForm
	open={creating}
	title="New playlist"
	submitLabel="Create"
	onclose={() => (creating = false)}
	onsave={async ({ name, description }) => {
		const p = await playlists.create(name, description);
		await goto(`/app/playlists/${p.id}`);
	}}
/>

<style>
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 1rem;
		padding-block: 1rem 1.5rem;
	}
	/* Phones (no page title): more room between the button and the covers. */
	@media (max-width: 720px), (max-height: 520px) {
		.head {
			padding-bottom: 2.5rem;
		}
	}
	h1 {
		font-size: clamp(2.2rem, 5vw, 3rem);
	}
	.grid {
		position: relative; /* card positions (offsetLeft/Top) are measured from here */
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
		gap: 2rem 1.5rem;
	}
	.cell {
		position: relative;
		touch-action: pan-y; /* a finger can still scroll the page until a card is lifted */
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none; /* no link preview on long-press */
	}
	.cell :global(a),
	.cell :global(img) {
		-webkit-user-drag: none;
	}
	.arranging {
		cursor: grabbing;
	}
	.cell.dragging {
		z-index: 5;
		scale: 1.05;
		filter: drop-shadow(0 14px 22px rgba(0, 0, 0, 0.3));
	}
	.cell:not(.dragging) {
		transition: scale 0.15s ease;
	}

	@media (max-width: 520px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.grid :global(.sleeve) {
			--w: calc((100vw - 4rem) / 2 / 1.28);
		}
	}
	.state {
		display: grid;
		justify-items: start;
		gap: 1rem;
		color: var(--muted);
		padding-block: 2rem;
	}
	.empty {
		padding: 2rem;
		justify-items: center;
		text-align: center;
	}
	.empty h2 {
		color: var(--text);
		font-size: 1.8rem;
		margin: 0;
	}
</style>
