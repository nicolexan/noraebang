import type { CapacitorConfig } from '@capacitor/cli';

// The Android app (Capacitor) wraps the same SvelteKit build as the website, served from
// https://localhost inside the app. Build it with `pnpm android:sync`.
const config: CapacitorConfig = {
	appId: 'com.nicolexan.noraebang',
	appName: 'noraebang',
	webDir: 'build',
	server: {
		androidScheme: 'https',
		// Open straight into the library, not the public landing page.
		appStartPath: '/app'
	},
	plugins: {
		// Draw edge to edge, behind the status and navigation bars (the app's own background shows
		// there); the page pads itself with the safe-area insets (--sa-* in app.css).
		SystemBars: {
			insetsHandling: 'css',
			initialViewportFitValueHint: 'cover'
		}
	}
};

export default config;
