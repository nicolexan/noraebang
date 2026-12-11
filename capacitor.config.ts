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
	}
};

export default config;
