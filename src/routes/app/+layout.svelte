<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	import { albums } from '#lib/albums.svelte.ts';
	import { isSignedIn, login, logout, profile, type Profile } from '#lib/auth.ts';
	import { library } from '#lib/library.svelte.ts';
	import { player } from '#lib/player.svelte.ts';
	import { playlists } from '#lib/playlists.svelte.ts';
	import { uploads } from '#lib/uploads.svelte.ts';
	import AddSongsPanel from '#lib/components/AddSongsPanel.svelte';
	import AddToPlaylist from '#lib/components/AddToPlaylist.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import EditDetails from '#lib/components/EditDetails.svelte';
	import EditStatus from '#lib/components/EditStatus.svelte';
	import NowPlaying from '#lib/components/NowPlaying.svelte';
	import PlayerBar from '#lib/components/PlayerBar.svelte';
	import QueuePanel from '#lib/components/QueuePanel.svelte';
	import ThemeControls from '#lib/components/ThemeControls.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import { views } from '#lib/ui.svelte.ts';

	let { children }: LayoutProps = $props();

	let ready = $state(false);
	let me = $state<Profile | null>(null);
	let photoFailed = $state(false);

	onMount(() => {
		if (!isSignedIn()) {
			void login(location.pathname + location.search);
			return;
		}
		me = profile();
		ready = true;
		void library.load();
		void playlists.load();
		void albums.load();
		void player.loadRecent();

		// Coming back to the tab after a while: refresh lists (and their cover links) if stale.
		const onVisible = () => {
			if (document.visibilityState !== 'visible') return;
			void library.load();
			void playlists.load();
		};
		document.addEventListener('visibilitychange', onVisible);
		return () => document.removeEventListener('visibilitychange', onVisible);
	});

	const SECTIONS = [
		{ id: 'library', href: '/app', label: 'Library' },
		{ id: 'albums', href: '/app/albums', label: 'Albums' },
		{ id: 'playlists', href: '/app/playlists', label: 'Playlists' }
	] as const;

	const section = $derived.by(() => {
		const path = page.url.pathname;
		if (path.startsWith('/app/albums')) return 'albums';
		if (path.startsWith('/app/playlists')) return 'playlists';
		if (path.startsWith('/app/upload')) return 'upload';
		return 'library';
	});

	const showPhoto = $derived(!!me?.picture && !photoFailed);
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if ready}
	<div class="shell" class:queue-open={views.sidePanel}>
	<header class="top">
		<a href="/app" class="brand" aria-label="Library">
			<img class="only-light" src="/img/wordmark-black.webp" alt="" width="720" height="321" />
			<img class="only-dark" src="/img/wordmark-white.webp" alt="" width="720" height="321" />
		</a>
		<nav class="nav" aria-label="Sections">
			{#each SECTIONS as s (s.id)}
				<a class="chip" href={s.href} aria-current={section === s.id ? 'page' : undefined}>
					{s.label}
				</a>
			{/each}
			<a
				class="chip upload"
				href="/app/upload"
				aria-label="Upload"
				title="Upload"
				aria-current={section === 'upload' ? 'page' : undefined}
			>
				<Icon name="upload" size={16} />
				<span class="label">Upload</span>
				{#if uploads.active}<span class="dot" aria-hidden="true"></span>{/if}
			</a>
		</nav>
		<div class="user">
			<ThemeControls />
			<span class="avatar" title={me?.name ?? me?.email}>
				{#if showPhoto}
					<img
						src={me?.picture}
						alt=""
						referrerpolicy="no-referrer"
						width="36"
						height="36"
						onerror={() => (photoFailed = true)}
					/>
				{:else}
					<!-- No Google photo: a generic person silhouette. -->
					<svg class="person" viewBox="0 0 36 36" aria-hidden="true">
						<defs>
							<clipPath id="avatar-clip"><circle cx="18" cy="18" r="18" /></clipPath>
						</defs>
						<g clip-path="url(#avatar-clip)">
							<rect width="36" height="36" class="bg" />
							<circle cx="18" cy="14" r="6.5" class="fg" />
							<ellipse cx="18" cy="33.5" rx="12" ry="10" class="fg" />
						</g>
					</svg>
				{/if}
			</span>
			<button class="icon-btn" aria-label="Sign out" title="Sign out" onclick={logout}>
				<Icon name="logout" size={18} />
			</button>
		</div>
	</header>

	<main class="content">
		{@render children()}
	</main>
	</div>

	<PlayerBar />
	<QueuePanel />
	<AddSongsPanel />
	<NowPlaying />
	<AddToPlaylist />
	<EditDetails />
	<EditStatus />
	<Toast />
{:else}
	<p class="signing-in">Signing you in…</p>
{/if}

<style>
	/* Wide screens: the queue panel takes a column on the right and the page shifts over. */
	.shell {
		transition: padding-right 0.2s ease;
	}
	@media (min-width: 1280px) {
		.shell.queue-open {
			padding-right: calc(var(--side-w) + 1.5rem);
		}
	}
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
	.brand img {
		height: 40px;
		width: auto;
	}
	.nav {
		display: flex;
		gap: 0.6rem;
	}
	.chip.upload {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
	/* Pulsing dot while uploads are in progress (visible from any page). */
	.dot {
		position: absolute;
		top: 2px;
		right: 2px;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--accent);
		animation: blink 1.2s ease-in-out infinite;
	}
	@keyframes blink {
		50% {
			opacity: 0.3;
		}
	}
	.user {
		display: flex;
		align-items: center;
		gap: 0.9rem;
	}
	.avatar {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		overflow: hidden;
		background: var(--surface);
		box-shadow: var(--raise-sm);
	}
	.avatar img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.person {
		width: 100%;
		height: 100%;
	}
	.person .bg {
		fill: #c9c9c7;
	}
	.person .fg {
		fill: #f3f3f2;
	}
	:global([data-theme='dark']) .person .bg {
		fill: #45464b;
	}
	:global([data-theme='dark']) .person .fg {
		fill: #8e8f95;
	}
	.user .icon-btn {
		width: 2.5rem;
		height: 2.5rem;
	}
	/* Page headers (Library, Albums, an album or playlist's name...) in the accent colour. */
	.content :global(h1) {
		color: var(--accent);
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

	/* Phones: tabs get their own row under the logo. */
	@media (max-width: 720px) {
		.top {
			flex-wrap: wrap;
			row-gap: 0.9rem;
		}
		.nav {
			order: 3;
			width: 100%;
			justify-content: center;
		}
		.chip.upload .label {
			display: none;
		}
		.brand img {
			height: 34px;
		}
	}
</style>
