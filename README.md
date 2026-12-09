# 노래방 · Noraebang

A personal, self-hosted music streamer for music I own: a "singing room" for my purchased MP3s.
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
design/                        original logos and font (inspiration images are gitignored)
```

## Deploying
Pushing to `main` runs `.github/workflows/deploy.yml`: check → build → sync to S3 → CloudFront invalidation.
Repo secrets: `ROLE_DEPLOY` (GitHub OIDC role) and `DIST_ID` (CloudFront distribution ID).

## Fonts
Headers use SSShinb7 by 상상토끼 (sangsangfont.com), embedded under its licence. It's split into
Latin and Hangul WOFF2 subsets so pages only download the glyphs they use.
