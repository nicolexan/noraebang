// The repo lives in OneDrive, which turns freshly synced files into placeholders that Gradle
// sometimes can't read ("not a regular file"). So on Windows the Android build takes the web
// files from a copy outside OneDrive, next to its build output (see android/app/build.gradle).
import { cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.LOCALAPPDATA) {
	const copy = join(process.env.LOCALAPPDATA, 'noraebang-android-build', 'web-assets');
	rmSync(copy, { recursive: true, force: true });
	cpSync('android/app/src/main/assets', copy, { recursive: true });
	console.log(`web files for the Android build -> ${copy}`);
}
