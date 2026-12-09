<script lang="ts">
	import { page } from '$app/state';
	import Notice from '#lib/components/Notice.svelte';

	const notFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{notFound ? 'Not found' : 'Error'} · noraebang</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<Notice title={notFound ? 'Nothing playing here' : 'Something went wrong'}>
	<p>
		{notFound
			? "This page doesn't exist. It might have been moved, or the link is off by a track."
			: 'An unexpected error happened. Please try again in a moment.'}
	</p>
	<a class="btn" href="/">Back home</a>
</Notice>
