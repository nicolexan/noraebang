<script lang="ts">
	// Small status pill while edited songs are saved in the background: "Saving 3/12", then
	// "Saved", or what failed with a retry. Sits where toasts pop up (just above one if both show).
	import { fly } from 'svelte/transition';
	import { edits } from '#lib/edits.svelte.ts';
	import { toast } from '#lib/ui.svelte.ts';
	import Icon from './Icon.svelte';

	const failed = $derived(edits.failed.length);
	const plural = (n: number) => (n === 1 ? 'song' : 'songs');
</script>

{#if edits.total > 0}
	<div class="pill neu" class:above-toast={toast.message} role="status" aria-live="polite" transition:fly={{ y: 12, duration: 180 }}>
		{#if edits.busy}
			<span class="spinner" aria-hidden="true"></span>
			<span>
				{#if edits.total === 1}Saving changes…{:else}Saving {edits.saved + failed}/{edits.total} songs…{/if}
			</span>
		{:else if failed}
			<span class="bad" aria-hidden="true">!</span>
			<span title={edits.error ?? undefined}>{failed} {plural(failed)} couldn't be saved</span>
			<button class="link" onclick={() => edits.retry()}>Retry</button>
			<button class="x" aria-label="Dismiss" onclick={() => edits.dismiss()}>
				<Icon name="close" size={14} />
			</button>
		{:else}
			<span class="ok" aria-hidden="true"><Icon name="check" size={14} /></span>
			<span>{edits.total === 1 ? 'Saved' : `Saved ${edits.total} songs`}</span>
		{/if}
	</div>
{/if}

<style>
	.pill {
		position: fixed;
		left: 50%;
		translate: -50% 0;
		bottom: calc(var(--dock) + 1rem); /* same spot as toasts, above the player bar */
		transition: bottom 0.2s ease;
		z-index: 20;
		display: flex;
		align-items: center;
		gap: 0.55rem;
		padding: 0.55rem 0.95rem;
		border-radius: 999px;
		font-size: 0.85rem;
		font-weight: 600;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.pill.above-toast {
		bottom: calc(var(--dock) + 4.5rem);
	}
	.spinner {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		border: 2px solid color-mix(in srgb, var(--accent) 25%, transparent);
		border-top-color: var(--accent);
		animation: spin 0.8s linear infinite;
	}
	@keyframes spin {
		to {
			rotate: 1turn;
		}
	}
	.ok,
	.bad {
		display: grid;
		place-items: center;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		color: var(--bg);
		font-size: 0.75rem;
		font-weight: 800;
	}
	.ok {
		background: var(--accent);
	}
	.bad {
		background: var(--danger);
	}
	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		cursor: pointer;
	}
	.x {
		display: grid;
		place-items: center;
		padding: 0.15rem;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--muted);
		cursor: pointer;
	}
	.x:hover {
		color: var(--text);
	}
</style>
