<script lang="ts">
	import { toast } from '#lib/ui.svelte.ts';
</script>

<div class="toast-region" role="status" aria-live="polite">
	{#if toast.message}
		<p class="toast neu">{toast.message}</p>
	{/if}
</div>

<style>
	.toast-region {
		position: fixed;
		left: 50%;
		translate: -50% 0;
		bottom: calc(var(--dock) + 1rem); /* above the player bar (and phone tab bar) */
		z-index: 20;
		pointer-events: none;
	}
	.toast {
		padding: 0.7rem 1.25rem;
		border-radius: 999px;
		font-weight: 600;
		white-space: nowrap;
		animation: rise 0.2s ease-out;
	}
	@keyframes rise {
		from {
			opacity: 0;
			translate: 0 8px;
		}
	}
</style>
