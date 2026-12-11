# noraebang — to do

## Next up
- [x] **In-app metadata editing**: edit mode (pencil in the header), then pick a song or album. Rewrites the
  ID3 tags inside the MP3 in S3 (`PATCH /tracks/{id}`), saving in the background with a status pill.
- [x] Change an album's cover art from the app (Edit album, written into each song's MP3).

## Fixes / polish
- [x] "Recently played" tab in the queue panel (like Spotify).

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
