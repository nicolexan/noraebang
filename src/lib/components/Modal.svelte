<script lang="ts">
	// Neumorphic wrapper around the native <dialog> (focus trap, Esc to close, backdrop).
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let {
		open,
		title,
		wide = false,
		onclose,
		children
	}: { open: boolean; title: string; wide?: boolean; onclose: () => void; children: Snippet } =
		$props();

	let dialog: HTMLDialogElement;

	$effect(() => {
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	class:wide
	onclose={onclose}
	onclick={(e) => e.target === dialog && onclose()}
	aria-labelledby="modal-title"
>
	{#if open}
		<div class="panel">
			<header>
				<h2 id="modal-title">{title}</h2>
				<button class="icon-btn" aria-label="Close" onclick={onclose}>
					<Icon name="close" size={18} />
				</button>
			</header>
			{@render children()}
		</div>
	{/if}
</dialog>

<style>
	dialog {
		width: min(440px, 100% - 2rem);
		max-height: min(80dvh, 640px);
		padding: 0;
		border: 0;
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		box-shadow: var(--raise);
	}
	dialog.wide {
		width: min(540px, 100% - 2rem);
	}
	dialog::backdrop {
		background: color-mix(in srgb, var(--bg) 40%, rgba(0, 0, 0, 0.45));
		backdrop-filter: blur(3px);
	}
	.panel {
		display: grid;
		gap: 1.25rem;
		padding: 1.5rem;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	h2 {
		font-size: 1.6rem;
	}
	header .icon-btn {
		width: 2.25rem;
		height: 2.25rem;
		flex: none;
	}
</style>
