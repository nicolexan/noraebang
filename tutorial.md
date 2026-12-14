# Adding music to noraebang (local notes, not committed)

## Library location
- Bucket: `noraebang-library`
- My folder: `s3://noraebang-library/users/<slug>/music/`
- Slug = the value next to my email in the `NORAEBANG_ALLOWED_USERS` GitHub secret
  (e.g. `{"me@gmail.com":"nicole"}` → `nicole`). Lowercase, must match exactly.
- Can't remember it? Lambda console → `noraebang-presignup` → Configuration →
  Environment variables → `ALLOWED_USERS`.

## One-time setup
```powershell
winget install yt-dlp.yt-dlp
winget install Gyan.FFmpeg
aws login            # or: aws configure
```
Open a new terminal after installing.

## A) Upload purchased MP3s
Test with one album first:
```powershell
aws s3 sync "C:\path\to\album" s3://noraebang-library/users/<slug>/music/ --exclude "*" --include "*.mp3"
```

## B) Song only available on YouTube
Only for songs I have the right to keep.

1. Download as MP3, with the thumbnail as cover art:
   ```powershell
   yt-dlp -x --audio-format mp3 --audio-quality 0 --embed-thumbnail --embed-metadata -o "%(uploader)s - %(title)s.%(ext)s" "<youtube-url>"
   ```
2. Set the tags (no re-encode; `-map 0` keeps the cover) OR you can now edit the metadata of the MP3 within our app
:
   ```powershell
   ffmpeg -i download.mp3 -map 0 -c copy -id3v2_version 3 `
     -metadata title="Misty" `
     -metadata artist="Emma Nissen" `
     -metadata genre="Jazz" `
     -metadata album="Singles" `
     "Emma Nissen - Misty.mp3"
   ```
   Without an album tag it shows as "Unknown Album". Delete `download.mp3` afterwards.
   GUI alternative: Mp3tag (free).
3. Upload:
   ```powershell
   aws s3 cp "Emma Nissen - Mr. Paganini.mp3" "s3://noraebang-library/users/<slug>/music/Emma Nissen/"
   ```

## Check it worked (within a few seconds)
- DynamoDB → table `noraebang` → Explore items: one `TRACK#…` row per song.
- S3 → `users/<slug>/art/`: one cover per album (if the file had embedded art).
- Problems: CloudWatch log group `/aws/lambda/noraebang-ingest`.

## How indexing behaves
- Re-uploading the same path updates the row and keeps the original "added" date.
- Deleting the file removes its row. Versioning keeps the file recoverable for 30 days.
- Missing tags: title falls back to the filename; artist, album and genre fall back to "Unknown…".
- Both `.mp3` and `.MP3` are indexed.

## Troubleshooting
- No `noraebang-library` bucket: make sure the deploy ran with `dry_run = false` and
  the log shows `Apply complete!`. If the apply failed with `BucketAlreadyExists`,
  change `library_bucket_name` in `Terraform/noraebang/library.tf` and re-apply.