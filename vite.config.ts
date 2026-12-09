import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Static build for S3 + CloudFront. The landing page is prerendered; everything
			// else (the signed-in app) is served by the 200.html SPA shell, which CloudFront
			// returns for any path that isn't a real file.
			adapter: adapter({
				fallback: '200.html'
			})
		})
	]
});
