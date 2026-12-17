# noraebang — to do

## Next up
- [x] **In-app metadata editing**: edit mode (pencil in the header), then pick a song or album. Rewrites the
  ID3 tags inside the MP3 in S3 (`PATCH /tracks/{id}`), saving in the background with a status pill.
- [x] Change an album's cover art from the app (Edit album, written into each song's MP3).
- [x] Open instantly: show the library saved on the device, then refresh it; keep covers on the device.
- [ ] One startup request: combine the five the app makes when it opens (`/tracks`, `/playlists`,
  `/albums/pins`, `/recent`, `/shuffle`) into a single endpoint, e.g. `GET /startup`. Mostly helps the first
  open on a device and how soon the refresh lands. Deploy Cloud first, then the app; keep the old
  endpoints, since the app still reloads lists one at a time.

## Fixes / polish
- [x] "Recently played" tab in the queue panel (like Spotify).

## Android app (Capacitor)
- [x] Install Android Studio + JDK 21 (still to do: first-run wizard to download the Android SDK).
- [x] Wrap the web app with Capacitor (`pnpm android:sync`, then `pnpm android:open`).
- [x] App icon + splash screen from the noraebang logo (`scripts/android-icons.py`).
- [x] Sign-in through the system browser with the `noraebang://callback` deep link (test on phone).
- [x] Background playback + lock-screen controls (`@capgo/capacitor-media-session`, test on phone).
- [x] Offline downloads by album/playlist (cloud button on their pages), with a "Cloud" tab showing
  what's on the phone and its size (test on phone).
- [x] Offline cover art: saved with each downloaded album/playlist (test on phone).
- [ ] Android Auto, in phases:
  1. Native playback: Media3 `MediaLibraryService` + ExoPlayer, controlled from the app through a small
     Capacitor plugin (player.svelte.ts gets a web `<audio>` backend and a native one). Replaces the
     media-session plugin + wake-lock workaround; also the base for downloads.
  2. Android Auto: hand the sign-in tokens to native (stored securely, refreshed there), a browse tree
     (Recently played · Playlists · Albums · Library), stream links fetched as songs play, manifest
     entries + a small monochrome car icon.
  3. Test with the Desktop Head Unit (Android SDK), then in the car (Android Auto developer mode →
     "Unknown sources", since the app is sideloaded). Later: "Hey Google, play … on noraebang".
- [ ] Build a signed APK and install it with `adb`.

## Maybe
- [ ] Lyrics view in Now Playing (replaces the turntable on phones, beside it on desktop; landscape stays as is).
  1. Backend: one lyrics record per song. `GET /tracks/{id}/lyrics` returns saved lyrics, or looks them up
     once and remembers the result (also "not found"); `PUT` saves your own, which lookups never overwrite.
     Sources in order: added by hand (pasted or `.lrc`), embedded in the MP3, then LRCLIB (check its API and
     terms first; it would see the title, artist, album and length).
  2. View: timed lyrics highlight and follow the current line, tap a line to jump there, scrolling by hand
     pauses the follow. Plain lyrics just scroll. Covers: only use timed lyrics if the song length matches.
  3. Editing: lyrics box in the song form, plus a timing adjustment.
  4. Offline: save lyrics with downloaded albums/playlists.
  - Decide: OK with LRCLIB lookups? Also write lyrics into the MP3s, or keep them in the database only?

## Last: second listener
- [x] Add their email + slug to the `NORAEBANG_ALLOWED_USERS`
- [x] Add them as a test user on the Google OAuth consent screen.
- [x] Redeploy the Terraform workflow.
