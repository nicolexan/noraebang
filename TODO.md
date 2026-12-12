# noraebang — to do

## Next up
- [x] **In-app metadata editing**: edit mode (pencil in the header), then pick a song or album. Rewrites the
  ID3 tags inside the MP3 in S3 (`PATCH /tracks/{id}`), saving in the background with a status pill.
- [x] Change an album's cover art from the app (Edit album, written into each song's MP3).

## Fixes / polish
- [x] "Recently played" tab in the queue panel (like Spotify).

## Android app (Capacitor)
- [x] Install Android Studio + JDK 21 (still to do: first-run wizard to download the Android SDK).
- [x] Wrap the web app with Capacitor (`pnpm android:sync`, then `pnpm android:open`).
- [x] App icon + splash screen from the noraebang logo (`scripts/android-icons.py`).
- [x] Sign-in through the system browser with the `noraebang://callback` deep link (test on phone).
- [x] Background playback + lock-screen controls (`@capgo/capacitor-media-session`, test on phone).
- [ ] Offline downloads, with a Storage screen to see sizes and remove them easily.
- [ ] Maybe: Android Auto. Needs a native media browser service (browse playlists/albums on the car
  screen) and native playback (ExoPlayer), since the car can start music without the app open.
  Sideloaded apps also need "unknown sources" on in Android Auto's developer settings.
  (Bluetooth car audio already works: title, artist and controls via the media session.)
- [ ] Build a signed APK and install it with `adb`.

## Last: second listener
- [x] Add their email + slug to the `NORAEBANG_ALLOWED_USERS`
- [x] Add them as a test user on the Google OAuth consent screen.
- [x] Redeploy the Terraform workflow.
