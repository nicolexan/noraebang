<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import { isSignedIn } from '#lib/auth.ts';
	import { isNative } from '#lib/native.ts';

	// The landing page is for the website; the Android app goes straight to the library
	// (unless you've just signed out, so it doesn't bounce you straight back to Google).
	onMount(() => {
		if (isNative() && isSignedIn()) void goto('/app', { replaceState: true });
	});

	const title = '노래방 · noraebang';
	const description =
		'A personal, self-hosted music streamer for music I actually own. Private, invite-only, on the web and on mobile.';

	// Decorative demo player in the hero.
	let playing = $state(false);

	const features: { icon: IconName; title: string; body: string }[] = [
		{
			icon: 'disc',
			title: 'My files, my library',
			body: 'Purchased MP3s live in my own cloud storage.'
		},
		{
			icon: 'list',
			title: 'Customizable playlists',
			body: 'Custom names, cover art and descriptions. Drag songs and playlists into any order, with favourites pinned to the top.'
		},
		{
			icon: 'tag',
			title: 'Browse by genre',
			body: 'Tags are read straight from each file, so the library sorts itself by genre, artist and album.'
		},
		{
			icon: 'music',
			title: 'A turntable to look at',
			body: 'Now Playing spins the album art on a record. On a phone, swipe it to skip and tap it to pause.'
		},
		{
			icon: 'shuffle',
			title: 'Picks up anywhere',
			body: 'Recently played songs and shuffle settings follow me between the web and my phone.'
		},
		{
			icon: 'edit',
			title: 'Fix it in the app',
			body: 'Wrong title or an ugly cover? Edits are written back into the MP3 itself.'
		},
		{
			icon: 'bucket',
			title: 'Any look I like',
			body: 'Pick an accent colour and a title font, then pour the colour over the whole app, in light or dark.'
		},
		{
			icon: 'phone',
			title: 'Offline on Android',
			body: 'Download albums and playlists to my phone for flights, then clear them with one tap.'
		},
		{
			icon: 'lock',
			title: 'Private by design',
			body: 'Invite-only Google sign-in. Each listener gets their own separate library.'
		}
	];

	// Screenshots of the real app, filled with an invented library (static/img/app).
	const phones = [
		{ name: 'phone-playlist', alt: 'A playlist page on a phone in peach, with a pen-written title', caption: 'Playlists with their own covers' },
		{ name: 'phone-album', alt: 'An album page on a phone in deep violet, with an ornate script title', caption: 'Albums, dressed up' },
		{ name: 'phone-now-playing', alt: 'The turntable on a phone in deep blue', caption: 'Swipe the record to skip' },
		{ name: 'phone-theme', alt: 'The theme menu on a phone in pastel blue, with a colour slider and eight title fonts', caption: 'Pick a colour and a title font' }
	];

	const stack = [
		['Frontend', 'SvelteKit static site on S3 + CloudFront'],
		['Sign-in', 'Amazon Cognito + Google, gated by an email allowlist Lambda'],
		['API', 'API Gateway + Python Lambda + DynamoDB'],
		['Streaming', 'Private S3 library served through short-lived signed URLs'],
		['Mobile', 'The same app wrapped with Capacitor for Android'],
		['Infra', 'Terraform, deployed by GitHub Actions over OIDC']
	];
</script>

<svelte:head>
	<link rel="preload" href="/fonts/ssshinb7-latin.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content="https://noraebang.nicolexan.com/" />
	<meta property="og:image" content="https://noraebang.nicolexan.com/og.png" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<!-- A desktop screenshot that follows light/dark mode. -->
{#snippet wide(name: string, alt: string, caption: string)}
	<figure>
		<img class="shot only-light" src="/img/app/{name}-light.webp" {alt} width="1920" height="1200" loading="lazy" decoding="async" />
		<img class="shot only-dark" src="/img/app/{name}-dark.webp" {alt} width="1920" height="1200" loading="lazy" decoding="async" />
		<figcaption>{caption}</figcaption>
	</figure>
{/snippet}

<header class="nav">
	<a href="/" class="brand" aria-label="noraebang home">
		<img class="only-light" src="/img/wordmark-black.webp" alt="" width="720" height="321" />
		<img class="only-dark" src="/img/wordmark-white.webp" alt="" width="720" height="321" />
	</a>
	<a class="btn" href="/app">Sign in</a>
</header>

<main>
	<section class="hero">
		<div class="hero-copy">
			<p class="eyebrow">노래방 · <em>noraebang</em></p>
			<h1>A noraebang for the music I love dearly.</h1>
			<p class="lede">
				I'm abandoning my music streaming subscriptions and built my own. noraebang is a customizable personal music library on the cloud.
				You'll be able to stream the music you own while paying pennies for the storage. I love directly supporting the artists I listen to.
			</p>
			<div class="cta">
				<a class="btn primary" href="/app">
					<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
						<path
							fill="#4285F4"
							d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
						/>
						<path
							fill="#34A853"
							d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"
						/>
						<path
							fill="#FBBC05"
							d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"
						/>
						<path
							fill="#EA4335"
							d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z"
						/>
					</svg>
					Sign in with Google
				</a>
				<a class="btn" href="#how">How it's built</a>
			</div>
			<p class="note">Invite only. This is a private library, not a public service.</p>
		</div>

		<div class="player neu" aria-label="Decorative player preview">
			<div class="dial-ring">
				<div class="dial" class:spinning={playing}>
					<img class="only-light" src="/img/dog-black.webp" alt="" width="640" height="537" />
					<img class="only-dark" src="/img/dog-white.webp" alt="" width="640" height="573" />
				</div>
			</div>
			<div class="track">
				<h2>Track 01</h2>
				<p>Your library</p>
			</div>
			<div class="progress" aria-hidden="true">
				<div class="times"><span>1:24</span><span>-2:31</span></div>
				<div class="bar"><div class="fill" class:moving={playing}></div></div>
			</div>
			<div class="controls">
				<button class="icon-btn" aria-label="Previous (demo)" tabindex="-1"><Icon name="prev" /></button>
				<button
					class="icon-btn big"
					aria-label={playing ? 'Pause demo' : 'Play demo'}
					aria-pressed={playing}
					onclick={() => (playing = !playing)}
				>
					<Icon name={playing ? 'pause' : 'play'} />
				</button>
				<button class="icon-btn" aria-label="Next (demo)" tabindex="-1"><Icon name="next" /></button>
			</div>
		</div>
	</section>

	<section class="preview" aria-labelledby="preview-title">
		<h2 id="preview-title" class="section-title">A look inside</h2>
		<p class="muted">
			This is the real app with a made-up library. The songs, artists and covers here are all invented.
		</p>

		{@render wide('library', 'The library: pinned covers, genre filters, songs and the player', 'The library')}
		{@render wide('now-playing', 'Now Playing: a turntable with the album art on the record', 'Now Playing')}

		<h3 class="phones-title">And on my phone, in any colour and font</h3>
		<div class="phones">
			{#each phones as p (p.name)}
				<figure>
					<img class="shot phone" src="/img/app/{p.name}.webp" alt={p.alt} width="780" height="1688" loading="lazy" decoding="async" />
					<figcaption>{p.caption}</figcaption>
				</figure>
			{/each}
		</div>
		<figure class="sideways">
			<img class="shot phone" src="/img/app/landscape.webp" alt="A phone on its side in deep red: the album cover leaning against the turntable" width="1688" height="780" loading="lazy" decoding="async" />
			<figcaption>Turn it sideways and leave it on the desk</figcaption>
		</figure>
	</section>

	<section class="features" aria-labelledby="features-title">
		<h2 id="features-title" class="section-title">What it does</h2>
		<ul class="grid">
			{#each features as f (f.title)}
				<li class="card neu">
					<span class="badge"><Icon name={f.icon} /></span>
					<h3>{f.title}</h3>
					<p>{f.body}</p>
				</li>
			{/each}
		</ul>
	</section>

	<section id="how" class="how neu" aria-labelledby="how-title">
		<div>
			<h2 id="how-title" class="section-title">How it's built</h2>
			<p class="muted">
				Serverless on AWS, built to cost cents a month for a household-sized library.
			</p>
		</div>
		<dl class="stack">
			{#each stack as [k, v] (k)}
				<div>
					<dt>{k}</dt>
					<dd>{v}</dd>
				</div>
			{/each}
		</dl>
	</section>
</main>

<footer class="footer">
	<img class="only-light" src="/img/dog-black.webp" alt="" width="640" height="537" />
	<img class="only-dark" src="/img/dog-white.webp" alt="" width="640" height="573" />
	<p>Built by <a href="https://www.nicolexan.com">Nicole An</a></p>
</footer>

<style>
	.nav,
	main,
	.footer {
		width: min(1120px, 100% - 2rem);
		margin-inline: auto;
	}

	/* The landing page always has its handwritten titles. */
	main {
		--font-head: var(--font-hand);
		--head-weight: 400;
		--head-leading: 1.15;
	}

	/* ---------- Nav ---------- */
	.nav {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-block: 1.25rem;
	}
	.brand img {
		height: 44px;
		width: auto;
	}

	/* ---------- Hero ---------- */
	.hero {
		display: grid;
		grid-template-columns: 1.15fr 1fr;
		gap: clamp(2rem, 5vw, 4.5rem);
		align-items: center;
		padding-block: clamp(2rem, 6vw, 5rem);
	}
	.eyebrow {
		color: var(--muted);
		font-size: 0.95rem;
		margin-bottom: 1rem;
	}
	.eyebrow em {
		font-style: normal;
		color: var(--accent);
	}
	h1 {
		font-size: clamp(2.4rem, 5.5vw, 4rem);
	}
	.lede {
		margin-top: 1.25rem;
		font-size: 1.125rem;
		color: var(--muted);
		max-width: 34rem;
	}
	.cta {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-top: 2rem;
	}
	.btn.primary {
		font-size: 1.05rem;
		padding: 1rem 1.6rem;
	}
	.note {
		margin-top: 1.25rem;
		font-size: 0.875rem;
		color: var(--muted);
	}

	/* ---------- Demo player (after the neumorphic inspiration) ---------- */
	.player {
		padding: clamp(1.75rem, 4vw, 2.75rem);
		display: grid;
		justify-items: center;
		gap: 1.75rem;
		max-width: 420px;
		width: 100%;
		justify-self: center;
	}
	.dial-ring {
		padding: 1.1rem;
		border-radius: 50%;
		box-shadow: var(--raise);
	}
	.dial {
		width: clamp(170px, 22vw, 230px);
		aspect-ratio: 1;
		border-radius: 50%;
		display: grid;
		place-items: center;
		box-shadow: var(--inset);
		/* faint record grooves */
		background: repeating-radial-gradient(
			circle at center,
			transparent 0 6px,
			color-mix(in srgb, var(--text) 4%, transparent) 6px 7px
		);
	}
	.dial img {
		width: 62%;
	}
	.dial.spinning {
		animation: spin 6s linear infinite;
	}
	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}
	.track {
		text-align: center;
	}
	.track h2 {
		font-size: 1.75rem;
	}
	.track p {
		color: var(--muted);
	}
	.progress {
		width: 100%;
	}
	.times {
		display: flex;
		justify-content: space-between;
		font-size: 0.8rem;
		color: var(--muted);
		margin-bottom: 0.4rem;
	}
	.bar {
		height: 10px;
		border-radius: 999px;
		box-shadow: var(--inset);
		padding: 2px;
	}
	.fill {
		height: 100%;
		width: 36%;
		border-radius: inherit;
		background: var(--text);
		opacity: 0.75;
	}
	.fill.moving {
		animation: progress 30s linear infinite;
	}
	@keyframes progress {
		from {
			width: 36%;
		}
		to {
			width: 100%;
		}
	}
	.controls {
		display: flex;
		align-items: center;
		gap: 1.5rem;
	}
	.icon-btn.big {
		width: 4rem;
		height: 4rem;
	}

	/* ---------- Screenshots ---------- */
	.preview {
		padding-block: clamp(2rem, 5vw, 4rem);
	}
	figure {
		margin: 2.25rem 0 0;
	}
	figcaption {
		margin-top: 0.9rem;
		text-align: center;
		font-size: 0.92rem;
		color: var(--muted);
	}
	.shot {
		display: block;
		width: 100%;
		height: auto;
		border-radius: clamp(14px, 2.2vw, 26px);
		box-shadow: var(--raise);
	}
	.phones-title {
		margin-top: 3.5rem;
		font-size: 1.6rem;
		text-align: center;
	}
	.phones {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(1rem, 2.6vw, 2rem);
	}
	.phone {
		border-radius: clamp(18px, 3vw, 34px);
	}
	.sideways {
		width: min(760px, 100%);
		margin-inline: auto;
	}

	/* ---------- Features ---------- */
	.section-title {
		font-size: clamp(1.8rem, 3.5vw, 2.4rem);
	}
	.features {
		padding-block: clamp(2rem, 5vw, 4rem);
	}
	.grid {
		list-style: none;
		padding: 0;
		margin: 2rem 0 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
		gap: 1.75rem;
	}
	.card {
		padding: 1.75rem;
	}
	.card h3 {
		font-size: 1.35rem;
		margin-top: 1.1rem;
	}
	.card p {
		margin-top: 0.5rem;
		color: var(--muted);
	}
	.badge {
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border-radius: 50%;
		box-shadow: var(--inset);
		color: var(--accent);
	}

	/* ---------- How it's built ---------- */
	.how {
		display: grid;
		grid-template-columns: 1fr 1.6fr;
		gap: 2rem;
		padding: clamp(1.75rem, 4vw, 3rem);
		margin-block: clamp(1rem, 4vw, 3rem);
	}
	.muted {
		color: var(--muted);
		margin-top: 0.75rem;
	}
	.stack {
		margin: 0;
		display: grid;
		gap: 1rem;
	}
	.stack div {
		display: grid;
		grid-template-columns: 7rem 1fr;
		gap: 1rem;
		padding-bottom: 1rem;
		border-bottom: 1px solid color-mix(in srgb, var(--muted) 25%, transparent);
	}
	.stack div:last-child {
		border-bottom: 0;
		padding-bottom: 0;
	}
	dt {
		font-weight: 600;
	}
	dd {
		margin: 0;
		color: var(--muted);
	}

	/* ---------- Footer ---------- */
	.footer {
		display: grid;
		justify-items: center;
		gap: 0.5rem;
		padding-block: 3rem 4rem;
		color: var(--muted);
		font-size: 0.9rem;
	}
	.footer img {
		width: 64px;
	}

	/* ---------- Small screens ---------- */
	@media (max-width: 820px) {
		.hero,
		.how {
			grid-template-columns: 1fr;
		}
	}
	/* Phones: swipe through the phone screenshots instead of shrinking them. */
	@media (max-width: 720px) {
		.phones {
			display: flex;
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			margin-inline: -1rem;
			width: auto;
			padding: 0 1rem 1rem;
		}
		.phones figure {
			flex: 0 0 min(68%, 280px);
			scroll-snap-align: center;
		}
	}
	@media (max-width: 480px) {
		.stack div {
			grid-template-columns: 1fr;
			gap: 0.15rem;
		}
		.cta .btn {
			flex: 1 1 100%;
			justify-content: center;
		}
	}
</style>
