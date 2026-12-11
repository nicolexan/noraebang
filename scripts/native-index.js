// The website's build/index.html is the prerendered landing page. Inside the Android app every
// route (and a reload on any of them) should boot the app instead, so use the SPA shell there.
import { copyFileSync } from 'node:fs';

copyFileSync('build/200.html', 'build/index.html');
console.log('build/index.html -> SPA shell (for Capacitor)');
