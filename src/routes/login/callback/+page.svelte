<script lang="ts">
	import { page } from '$app/state';
	import Notice from '#lib/components/Notice.svelte';

	// Cognito redirects here with ?code=... on success, or ?error=...&error_description=...
	// The PreSignUp allowlist Lambda rejects unknown accounts with "PreSignUp failed ...".
	const error = page.url.searchParams.get('error');
	const description = page.url.searchParams.get('error_description') ?? '';
	const notAllowed = description.includes('PreSignUp failed');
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
{:else if error}
	<Notice title="Sign-in didn't work">
		<p>Something went wrong while signing in. Please try again.</p>
		<a class="btn" href="/">Back home</a>
	</Notice>
{:else}
	<Notice title="Signed in">
		<p>Your account checks out. The library is coming soon.</p>
		<a class="btn" href="/app">Continue</a>
	</Notice>
{/if}
