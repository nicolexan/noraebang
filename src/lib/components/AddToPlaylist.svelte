<script lang="ts">
	// App-wide "Add to playlist" picker, opened with picker.open(trackIds).
	import { playlists } from '#lib/playlists.svelte.ts';
	import { picker, toast } from '#lib/ui.svelte.ts';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import Modal from './Modal.svelte';

	let newName = $state('');
	let busy = $state(false);

	const open = $derived(picker.trackIds !== null);
	const count = $derived(picker.trackIds?.length ?? 0);

	function close() {
		picker.close();
		newName = '';
	}

	async function addTo(id: string, name: string) {
		const ids = picker.trackIds;
		if (!ids || busy) return;
		busy = true;
		try {
			const added = await playlists.addTracks(id, ids);
			toast.show(added ? `Added to ${name}` : `Already in ${name}`);
			close();
		} catch {
			toast.show(`Couldn't add to ${name}`);
		} finally {
			busy = false;
		}
	}

	async function createWith(e: SubmitEvent) {
		e.preventDefault();
		const ids = picker.trackIds;
		if (!ids || !newName.trim() || busy) return;
		busy = true;
		try {
			const p = await playlists.create(newName.trim(), '', ids);
			toast.show(`Created ${p.name}`);
			close();
		} catch {
			toast.show("Couldn't create the playlist");
		} finally {
			busy = false;
		}
	}
</script>

<Modal {open} title={count > 1 ? `Add ${count} songs to…` : 'Add to playlist'} onclose={close}>
	<form class="new" onsubmit={createWith}>
		<input bind:value={newName} maxlength="100" placeholder="New playlist name" aria-label="New playlist name" />
		<button class="icon-btn" aria-label="Create playlist" disabled={!newName.trim() || busy}>
			<Icon name="plus" size={18} />
		</button>
	</form>

	{#if playlists.all.length}
		<ul class="list">
			{#each playlists.all as p (p.id)}
				{@const inAll = picker.trackIds?.every((t) => p.trackIds.includes(t))}
				<li>
					<button class="item" disabled={busy} onclick={() => addTo(p.id, p.name)}>
						<Cover src={p.coverUrl} size={40} />
						<span class="name">{p.name}</span>
						<span class="count">{p.trackIds.length}</span>
						{#if inAll}<span class="check"><Icon name="check" size={16} /></span>{/if}
					</button>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty">No playlists yet. Name one above to create it with this song.</p>
	{/if}
</Modal>

<style>
	.new {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}
	.new input {
		flex: 1;
	}
	.new .icon-btn {
		flex: none;
		width: 2.6rem;
		height: 2.6rem;
		color: var(--accent);
	}
	.new .icon-btn:disabled {
		opacity: 0.4;
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0.25rem;
		display: grid;
		gap: 0.4rem;
		max-height: 50dvh;
		overflow-y: auto;
	}
	.item {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 0.9rem;
		padding: 0.5rem 0.75rem;
		border: 0;
		border-radius: 14px;
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.item:hover {
		box-shadow: var(--raise-sm);
	}
	.name {
		flex: 1;
		min-width: 0;
		font-weight: 600;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.count {
		color: var(--muted);
		font-size: 0.85rem;
	}
	.check {
		color: var(--accent);
		display: grid;
	}
	.empty {
		color: var(--muted);
	}
</style>
