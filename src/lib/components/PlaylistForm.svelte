<script lang="ts">
	import Icon from './Icon.svelte';
	import Modal from './Modal.svelte';

	let {
		open,
		title,
		submitLabel = 'Save',
		initial = { name: '', description: '' },
		onsave,
		onclose,
		ondelete
	}: {
		open: boolean;
		title: string;
		submitLabel?: string;
		initial?: { name: string; description: string };
		onsave: (values: { name: string; description: string }) => Promise<void>;
		onclose: () => void;
		/** Editing an existing playlist: adds a Delete button (the page asks for confirmation). */
		ondelete?: () => Promise<void>;
	} = $props();

	let name = $state('');
	let description = $state('');
	let saving = $state(false);
	let error = $state<string | null>(null);

	// Reset the fields each time the form opens.
	$effect(() => {
		if (open) {
			name = initial.name;
			description = initial.description;
			error = null;
		}
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!name.trim()) return;
		saving = true;
		error = null;
		try {
			await onsave({ name: name.trim(), description: description.trim() });
			onclose();
		} catch (err) {
			error = err instanceof Error ? err.message : 'Could not save.';
		} finally {
			saving = false;
		}
	}
</script>

<Modal {open} {title} {onclose}>
	<form class="form" onsubmit={submit}>
		<label class="field">
			<span>Name</span>
			<!-- svelte-ignore a11y_autofocus -->
			<input bind:value={name} maxlength="100" required autofocus placeholder="Late night drives" />
		</label>
		<label class="field">
			<span>Description <em>(optional)</em></span>
			<textarea bind:value={description} maxlength="1000" rows="3"></textarea>
		</label>
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<div class="actions">
			{#if ondelete}
				<button type="button" class="delete" aria-label="Delete playlist" disabled={saving} onclick={ondelete}>
					<Icon name="trash" size={17} /> Delete
				</button>
			{/if}
			<button type="button" class="btn" onclick={onclose}>Cancel</button>
			<button type="submit" class="btn primary" disabled={saving || !name.trim()}>
				{saving ? 'Saving…' : submitLabel}
			</button>
		</div>
	</form>
</Modal>

<style>
	.form {
		display: grid;
		gap: 1.1rem;
	}
	.actions {
		display: flex;
		justify-content: end;
		gap: 0.75rem;
	}
	/* Set apart from Cancel and Save, on the left. */
	.delete {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		margin-right: auto;
		padding: 0.5rem 0;
		border: 0;
		background: none;
		color: var(--danger);
		font: 600 0.95rem var(--font-body);
		cursor: pointer;
	}
	.btn.primary {
		color: var(--accent);
	}
	.btn:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.error {
		color: var(--danger);
		font-size: 0.9rem;
	}
</style>
