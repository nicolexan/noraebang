# 노래방 · Noraebang

A personal, self-hosted music streamer for music I own.
Private and invite-only, on the web at **https://noraebang.nicolexan.com** and (later) on Android.

Infrastructure lives in the Cloud repo under `Terraform/noraebang`.

## Stack
- **Frontend:** SvelteKit (adapter-static). The landing page is prerendered; the signed-in app is a client-side SPA served from `200.html`.
- **Hosting:** private S3 bucket behind CloudFront (Origin Access Control).
- **Sign-in:** Amazon Cognito + Google, gated by an email allowlist (PreSignUp Lambda).
- **Planned:** API Gateway + Lambda + DynamoDB, private S3 music library, Capacitor Android app.

## Local development
Requires Node.js LTS and pnpm.

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm check      # type-check
pnpm build      # static site in ./build
pnpm preview    # serve the production build
```

## Project layout
```
src/routes/+page.svelte        public landing page
src/routes/app/                signed-in app (client-only)
src/routes/login/callback/     Cognito redirect target
src/lib/components/            shared components
static/fonts, static/img       optimized web assets
design/                        original logos and font 
```

## Deploying
Pushing to `main` runs `.github/workflows/deploy.yml`: check → build → sync to S3 → CloudFront invalidation.
Repo secrets: `ROLE_DEPLOY` (GitHub OIDC role) and `DIST_ID` (CloudFront distribution ID).

## Fonts
Headers use SSShinb7 by 상상토끼 (sangsangfont.com), embedded under its licence. It's split into
Latin and Hangul WOFF2 subsets so pages only download the glyphs they use.

The other title fonts (`static/fonts/titles`) are trimmed, renamed copies of Google Fonts under the SIL Open Font
License (licence files alongside): Gowun Batang, Do Hyeon, Nanum Pen Script, Nanum Myeongjo, Great Vibes and
Monsieur La Doulaise. Rebuild them with `scripts/title-fonts.py`.

# How streaming works & what it costs 

## How music gets from S3 to the browser
Audio goes **straight from S3 to the browser**. The API never handles audio; it only hands out a temporary signed link.

1. **Click a song.** The player (`src/lib/player.svelte.ts`) calls
   `GET https://api.noraebang.nicolexan.com/tracks/{id}/stream` with my Cognito ID token.
2. **API Gateway checks the token** with its Cognito JWT authorizer, then invokes the `noraebang-api` Lambda.
3. **The Lambda looks up the track under my user only** (`PK=USER#<slug>`, `SK=TRACK#<id>`).
   - Not mine → 404.
   - Mine → it creates a **presigned S3 GET URL** for `users/<slug>/music/...mp3`, valid for **2 hours**.
     This is a local signing step; nothing is downloaded.
4. **The browser plays straight from S3.** The URL becomes the `src` of a single `<audio>` element.
   The bucket is private; the signature in the URL is what lets S3 serve the file.
5. **Seeking and buffering use HTTP Range requests,** so playback starts fast and seeking only fetches the bytes it needs.

**Player behaviour:**
- Reuses a song's link until about 5 minutes before it expires.
- Fetches the next song's link ahead of time.
- If a link expires mid-song, gets a fresh one and resumes at the same position (once per track).
- Album covers are presigned links too, included in `GET /tracks` (valid about 6 hours).

## Monthly cost estimate
Assumes under 10 GB of music, about 3 hours of listening a day (≈ 10 GB streamed a month), us-east-1 list prices.
Rough estimate, not a quote.

| Item | Math | Monthly cost |
|---|---|---|
| S3 storage | 10 GB × $0.023/GB | about $0.23 |
| Old versions (kept 30 days) | only if files are replaced or deleted | about $0 |
| Streaming out of S3 | ~10 GB/month | **$0**: 100 GB/month of outbound transfer is included at no charge |
| S3 requests | a few thousand GETs | under $0.01 |
| API Gateway + Lambda | a few thousand calls | cents at most, usually free tier |
| DynamoDB (+ restore points) | table is kilobytes | about $0 |
| Cognito, certificate, CloudFront (site) | | $0 |
| Route 53 hosted zone | already paid for the portfolio | $0 extra |

**Total: about $0.25–$0.50 a month**, compared with about $12 a month for Spotify.

### When it would cost more
- **Over 100 GB a month streamed** (both listeners combined, plus any other AWS traffic): about $0.09/GB beyond that.
  8 hours a day is still only about 27 GB.
- **A bigger library:** 50 GB of music ≈ $1.15 a month in storage.
- **Offline downloads on the phone:** count once as transfer when downloaded, then free to replay.