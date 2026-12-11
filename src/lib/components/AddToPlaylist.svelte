<script lang="ts">
	// App-wide "Add to playlist" picker, opened with picker.open(trackIds).
	// A checklist: tap playlists to add (or, if already ticked, remove) the song(s); it stays
	// open so several playlists can be picked, then close with Esc or ×.
	import { playlists } from '#lib/playlists.svelte.ts';
	import type { Playlist } from '#lib/types.ts';
	import { picker, toast } from '#lib/ui.svelte.ts';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import Modal from './Modal.svelte';

	let newName = $state('');
	let creating = $state(false);
	let pending = $state<Record<string, boolean>>({});

	const open = $derived(picker.trackIds !== null);
	const ids = $derived(picker.trackIds ?? []);
	const count = $derived(ids.length);

	function close() {
		picker.close();
		newName = '';
	}

	/** 'all' = every selected song is in it, 'some' = a few are, 'none' = none are. */
	function membership(p: Playlist): 'all' | 'some' | 'none' {
		const n = ids.filter((t) => p.trackIds.includes(t)).length;
		return n === 0 ? 'none' : n === ids.length ? 'all' : 'some';
	}

	async function toggle(p: Playlist) {
		if (!count || pending[p.id]) return;
		const removing = membership(p) === 'all';
		pending[p.id] = true;
		try {
			if (removing) await playlists.removeTracks(p.id, ids);
			else await playlists.addTracks(p.id, ids);
		} catch {
			toast.show(removing ? `Couldn't remove from ${p.name}` : `Couldn't add to ${p.name}`);
		} finally {
			pending[p.id] = false;
		}
	}

	async function createWith(e: SubmitEvent) {
		e.preventDefault();
		const name = newName.trim();
		if (!count || !name || creating) return;
		creating = true;
		try {
			await playlists.create(name, '', ids);
			newName = '';
		} catch {
			toast.show("Couldn't create the playlist");
		} finally {
			creating = false;
		}
	}
</script>

<Modal {open} title={count > 1 ? `Add ${count} songs to…` : 'Add to playlist'} onclose={close}>
	<form class="new" onsubmit={createWith}>
		<input bind:value={newName} maxlength="100" placeholder="New playlist name" aria-label="New playlist name" />
		<button class="icon-btn" aria-label="Create playlist" disabled={!newName.trim() || creating}>
			<Icon name="plus" size={18} />
		</button>
	</form>

	{#if playlists.all.length}
		<ul class="list">
			{#each playlists.all as p (p.id)}
				{@const s = membership(p)}
				<li>
					<button
						class="item"
						role="checkbox"
						aria-checked={s === 'all' ? 'true' : s === 'some' ? 'mixed' : 'false'}
						disabled={pending[p.id]}
						onclick={() => toggle(p)}
					>
						<Cover src={p.coverUrl} size={40} />
						<span class="name">{p.name}</span>
						<span class="count">{p.trackIds.length}</span>
						<span class="box" class:on={s === 'all'} class:some={s === 'some'} aria-hidden="true">
							{#if s === 'all'}<Icon name="check" size={14} />{:else if s === 'some'}<Icon
									name="minus"
									size={14}
								/>{/if}
						</span>
					</button>
				</li>
			{/each}
		</ul>
		<p class="hint">Tap playlists to add or remove · Esc or × when done</p>
	{:else}
		<p class="empty">No playlists yet. Name one above to create it with {count > 1 ? 'these songs' : 'this song'}.</p>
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
	.item:disabled {
		cursor: progress;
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
	/* Round neumorphic checkbox: inset when empty, filled accent when ticked. */
	.box {
		flex: none;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		box-shadow: var(--inset);
		color: var(--bg);
		transition: background 0.15s ease;
	}
	.box.on,
	.box.some {
		background: var(--accent);
		box-shadow: none;
	}
	.box.some {
		opacity: 0.6;
	}
	.hint {
		margin: -0.5rem 0 0;
		text-align: center;
		color: var(--muted);
		font-size: 0.8rem;
	}
	.empty {
		color: var(--muted);
	}
</style>
