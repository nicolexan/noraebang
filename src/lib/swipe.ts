/**
 * `use:swipe` — swipe left/right on an element (Now Playing's record), with a little
 * follow-the-finger movement that springs back. A plain tap is left to the element's own
 * onclick; the click that follows a swipe is swallowed so a swipe doesn't also play/pause.
 */
export type SwipeOptions = { left?: () => void; right?: () => void };

const SWIPE_PX = 60; // how far a finger has to travel to count as a swipe
const FOLLOW = 0.35; // how much the element follows the finger…
const MAX_FOLLOW = 80; // …up to this many px

export function swipe(node: HTMLElement, options: SwipeOptions) {
	let opts = options;
	let start: { id: number; x: number; y: number } | null = null;
	let swallowClick = false;

	const follow = (dx: number) => {
		node.style.transition = 'none';
		node.style.translate = `${Math.max(-MAX_FOLLOW, Math.min(MAX_FOLLOW, dx * FOLLOW))}px 0`;
	};
	const release = () => {
		node.style.transition = ''; // back to the stylesheet's spring
		node.style.translate = '';
	};

	const down = (e: PointerEvent) => {
		if (e.button !== 0) return;
		start = { id: e.pointerId, x: e.clientX, y: e.clientY };
		swallowClick = false;
	};
	const move = (e: PointerEvent) => {
		if (start?.id === e.pointerId) follow(e.clientX - start.x);
	};
	const up = (e: PointerEvent) => {
		if (start?.id !== e.pointerId) return;
		const dx = e.clientX - start.x;
		const dy = e.clientY - start.y;
		start = null;
		release();
		if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
		swallowClick = true;
		(dx < 0 ? opts.left : opts.right)?.();
	};
	const cancel = () => {
		start = null;
		release();
	};
	const click = (e: MouseEvent) => {
		if (!swallowClick) return;
		swallowClick = false;
		e.preventDefault();
		e.stopImmediatePropagation();
	};

	node.addEventListener('pointerdown', down);
	node.addEventListener('pointermove', move);
	node.addEventListener('pointerup', up);
	node.addEventListener('pointercancel', cancel);
	node.addEventListener('click', click, true);
	return {
		update(next: SwipeOptions) {
			opts = next;
		},
		destroy() {
			node.removeEventListener('pointerdown', down);
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerup', up);
			node.removeEventListener('pointercancel', cancel);
			node.removeEventListener('click', click, true);
		}
	};
}
