# noraebang — to do

## Next up
- [ ] **In-app metadata editing**: fix a song's title, artist, album, genre, year or track number without re-uploading.
  - Decide first: save edits to the app library only (quick; mark edited fields so re-uploading the
    same file doesn't undo them), **or** also rewrite the ID3 tags inside the MP3 in S3 (file stays
    correct everywhere; needs mutagen in the API Lambda + a Terraform deploy).
  - Decide: per-song editing only, or also an "Edit album" button that changes album title / artist /
    genre / year for every song on the album at once.
  - Needs a new API route (e.g. `PATCH /tracks/{id}`).

## Fixes / polish
- [ ] Queue panel covers the right side of the full-screen Now Playing view on wide screens (song
      title and the queue button get hidden). Shift Now Playing over like the pages do.
- [ ] "Recently played" tab in the queue panel (like Spotify).
- [ ] Optional: a coloured dot per genre on the Library genre chips.

## Android app (Capacitor)
- [ ] Install Android Studio + JDK 21.
- [ ] Sign-in through the system browser with the `noraebang://callback` deep link.
- [ ] Background playback + lock-screen controls via a native media plugin (spike this first).
- [ ] Offline downloads, with a Storage screen to see sizes and remove them easily.
- [ ] Build a signed APK and install it with `adb`.

## Last: second listener
- [ ] Add their email + slug to the `NORAEBANG_ALLOWED_USERS`
- [ ] Add them as a test user on the Google OAuth consent screen.
- [ ] Redeploy the Terraform workflow.
