<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	import { isSignedIn, login, logout, profile, type Profile } from '#lib/auth.ts';
	import { library } from '#lib/library.svelte.ts';
	import { playlists } from '#lib/playlists.svelte.ts';
	import AddToPlaylist from '#lib/components/AddToPlaylist.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PlayerBar from '#lib/components/PlayerBar.svelte';
	import Toast from '#lib/components/Toast.svelte';

	let { children }: LayoutProps = $props();

	let ready = $state(false);
	let me = $state<Profile | null>(null);

	onMount(() => {
		if (!isSignedIn()) {
			void login(location.pathname + location.search);
			return;
		}
		me = profile();
		ready = true;
		void library.load();
		void playlists.load();

		// Coming back to the tab after a while: refresh lists (and their cover links) if stale.
		const onVisible = () => {
			if (document.visibilityState !== 'visible') return;
			void library.load();
			void playlists.load();
		};
		document.addEventListener('visibilitychange', onVisible);
		return () => document.removeEventListener('visibilitychange', onVisible);
	});

	const onPlaylists = $derived(page.url.pathname.startsWith('/app/playlists'));
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if ready}
	<header class="top">
		<a href="/app" class="brand" aria-label="Library">
			<img class="only-light" src="/img/wordmark-black.webp" alt="" width="720" height="321" />
			<img class="only-dark" src="/img/wordmark-white.webp" alt="" width="720" height="321" />
		</a>
		<nav class="nav" aria-label="Sections">
			<a class="chip" href="/app" aria-current={onPlaylists ? undefined : 'page'}>Library</a>
			<a class="chip" href="/app/playlists" aria-current={onPlaylists ? 'page' : undefined}>Playlists</a>
		</nav>
		<div class="user">
			{#if me?.picture}
				<img class="avatar" src={me.picture} alt="" referrerpolicy="no-referrer" width="36" height="36" />
			{/if}
			<button class="icon-btn" aria-label="Sign out" title="Sign out" onclick={logout}>
				<Icon name="logout" size={18} />
			</button>
		</div>
	</header>

	<main class="content">
		{@render children()}
	</main>

	<PlayerBar />
	<AddToPlaylist />
	<Toast />
{:else}
	<p class="signing-in">Signing you in…</p>
{/if}

<style>
	.top,
	.content {
		width: min(1080px, 100% - 2rem);
		margin-inline: auto;
	}
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-block: 1.25rem;
	}
	.nav {
		display: flex;
		gap: 0.6rem;
	}
	@media (max-width: 520px) {
		.brand img {
			height: 32px;
		}
		.avatar {
			display: none;
		}
	}
	.brand img {
		height: 40px;
		width: auto;
	}
	.user {
		display: flex;
		align-items: center;
		gap: 0.9rem;
	}
	.avatar {
		width: 36px;
		height: 36px;
		border-radius: 50%;
		box-shadow: var(--raise-sm);
	}
	.user .icon-btn {
		width: 2.5rem;
		height: 2.5rem;
	}
	.content {
		/* leave room for the floating player bar */
		padding-bottom: 9rem;
	}
	.signing-in {
		min-height: 100dvh;
		display: grid;
		place-items: center;
		color: var(--muted);
	}
</style>
