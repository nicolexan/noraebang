<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { completeLogin, login } from '#lib/auth.ts';
	import Notice from '#lib/components/Notice.svelte';

	// Cognito redirects here with ?code=... on success, or ?error=...&error_description=...
	// The PreSignUp allowlist Lambda rejects unknown accounts with "PreSignUp failed ...".
	const error = page.url.searchParams.get('error');
	const description = page.url.searchParams.get('error_description') ?? '';
	const notAllowed = description.includes('PreSignUp failed');

	let failed = $state<string | null>(null);

	onMount(async () => {
		if (error) return;
		try {
			const next = await completeLogin(page.url);
			await goto(next, { replaceState: true });
		} catch (err) {
			failed = err instanceof Error ? err.message : 'Sign-in failed.';
		}
	});
</script>

<svelte:head>
	<title>Signing in · noraebang</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if notAllowed}
	<Notice title="This is a private library">
		<p>
			noraebang is a personal music library and sign-in is invite only. That Google account isn't on
			the list.
		</p>
		<a class="btn" href="/">Back home</a>
	</Notice>
{:else if error || failed}
	<Notice title="Sign-in didn't work">
		<p>{failed ?? 'Something went wrong while signing in.'} Please try again.</p>
		<button class="btn" onclick={() => login()}>Try again</button>
	</Notice>
{:else}
	<Notice title="Signing you in…">
		<p>Just a moment.</p>
	</Notice>
{/if}
