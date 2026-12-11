<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { startNative } from '#lib/native.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Android app: listen for noraebang:// links (sign-in coming back from the browser).
	onMount(() => void startNative());
</script>

{@render children()}
