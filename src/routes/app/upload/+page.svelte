<script lang="ts">
	import { downloads } from '#lib/downloads.svelte.ts';
	import { filesFromDrop, isMp3, uploads, type UploadItem } from '#lib/uploads.svelte.ts';
	import CloudDownloads from '#lib/components/CloudDownloads.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let dragging = $state(false);
	let fileInput = $state<HTMLInputElement>();
	let folderInput = $state<HTMLInputElement>();

	async function onDrop(e: DragEvent) {
		e.preventDefault();
		dragging = false;
		if (!e.dataTransfer) return;
		const files = await filesFromDrop(e.dataTransfer);
		addFiles(files);
	}

	function onPicked(e: Event & { currentTarget: HTMLInputElement }) {
		addFiles([...(e.currentTarget.files ?? [])]);
		e.currentTarget.value = '';
	}

	/** From folders, quietly skip non-MP3s (cover.jpg etc.); single picks still show errors. */
	function addFiles(files: File[]) {
		const mp3s = files.filter(isMp3);
		uploads.add(files.length > 1 && mp3s.length ? mp3s : files);
	}

	function sizeLabel(bytes: number) {
		return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
	}

	function statusLabel(i: UploadItem) {
		switch (i.status) {
			case 'queued':
				return 'Waiting…';
			case 'uploading':
				return `Uploading ${Math.round(i.progress * 100)}%`;
			case 'processing':
				return 'Reading tags…';
			case 'done':
				return i.title ?? 'Added';
			case 'error':
				return i.error ?? 'Failed';
		}
	}
</script>

<svelte:head>
	<title>{downloads.available ? 'Cloud' : 'Upload'} · noraebang</title>
</svelte:head>

<!-- Android app: this is the "Cloud" tab: what's downloaded to the phone, then uploading. -->
{#if downloads.available}
	<CloudDownloads />
{/if}

<section class="head">
	<div>
		{#if downloads.available}
			<h2 class="upload-title">Upload</h2>
		{/if}
		<h1 class="phone-hide">Upload</h1>
		<p class="sub">
			MP3s go straight into your library. Titles, artists, genres and album art are read from each
			file's tags.
		</p>
	</div>
</section>

<div
	class="drop"
	class:dragging
	role="region"
	aria-label="Drop MP3 files or folders here"
	ondragenter={(e) => {
		e.preventDefault();
		dragging = true;
	}}
	ondragover={(e) => e.preventDefault()}
	ondragleave={(e) => {
		if (e.currentTarget === e.target) dragging = false;
	}}
	ondrop={onDrop}
>
	<span class="drop-icon"><Icon name="upload" size={30} /></span>
	<!-- In the Android app there's nothing to drop, and phones pick files, not folders. -->
	{#if !downloads.available}
		<p class="drop-title">Drop MP3s or album folders here</p>
	{/if}
	<div class="pick">
		<button class="btn" onclick={() => fileInput?.click()}>Choose files</button>
		{#if !downloads.available}
			<button class="btn" onclick={() => folderInput?.click()}>Choose a folder</button>
		{/if}
	</div>
	<input bind:this={fileInput} type="file" accept=".mp3,audio/mpeg" multiple hidden onchange={onPicked} />
	<input bind:this={folderInput} type="file" webkitdirectory multiple hidden onchange={onPicked} />
</div>

{#if uploads.items.length}
	<section class="queue" aria-labelledby="queue-title">
		<header>
			<h2 id="queue-title">
				{uploads.counts.done} of {uploads.counts.total} added
				{#if uploads.counts.failed}<span class="failed">· {uploads.counts.failed} failed</span>{/if}
			</h2>
			<button class="btn" disabled={!uploads.counts.done && !uploads.counts.failed} onclick={() => uploads.clearFinished()}>
				Clear finished
			</button>
		</header>

		<ul>
			{#each uploads.items as item (item.key)}
				<li class={item.status}>
					<span class="state-icon" aria-hidden="true">
						{#if item.status === 'done'}
							<Icon name="check" size={18} />
						{:else if item.status === 'error'}
							<Icon name="close" size={18} />
						{:else}
							<Icon name="music" size={18} />
						{/if}
					</span>
					<span class="info">
						<span class="name">{item.name}</span>
						<span class="status">{statusLabel(item)} · {sizeLabel(item.size)}</span>
						{#if item.status === 'uploading' || item.status === 'processing'}
							<span class="bar" aria-hidden="true">
								<span class="fill" class:indeterminate={item.status === 'processing'} style:width="{item.progress * 100}%"></span>
							</span>
						{/if}
					</span>
					{#if item.status === 'error' && isMp3(item.file)}
						<button class="icon-btn" aria-label="Retry {item.name}" title="Retry" onclick={() => uploads.retry(item.key)}>
							<Icon name="refresh" size={16} />
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.upload-title {
		font-size: 1.6rem;
		margin-bottom: 0.4rem;
	}
	.head {
		padding-block: 1rem 1.5rem;
	}
	h1 {
		font-size: clamp(2.2rem, 5vw, 3rem);
	}
	.sub {
		color: var(--muted);
		margin-top: 0.4rem;
	}

	.drop {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: clamp(2rem, 6vw, 3.5rem) 1.5rem;
		border-radius: var(--radius);
		box-shadow: var(--inset);
		text-align: center;
		transition: box-shadow 0.15s ease;
	}
	.drop.dragging {
		outline: 2px dashed var(--accent);
		outline-offset: -12px;
	}
	.drop-icon {
		display: grid;
		place-items: center;
		width: 4.5rem;
		height: 4.5rem;
		border-radius: 50%;
		color: var(--accent);
		box-shadow: var(--raise);
	}
	.drop-title {
		font-family: var(--font-head);
		font-size: 1.5rem;
	}
	.pick {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.9rem;
	}

	.queue {
		margin-top: 2.5rem;
	}
	.queue header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1rem;
	}
	h2 {
		font-size: 1.5rem;
	}
	.failed {
		color: var(--danger);
	}
	.btn:disabled {
		opacity: 0.5;
		cursor: default;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.6rem;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		padding: 0.75rem 1rem;
		border-radius: 18px;
		box-shadow: var(--raise-sm);
	}
	.state-icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 50%;
		box-shadow: var(--inset);
		color: var(--muted);
	}
	.done .state-icon {
		color: var(--accent);
	}
	.error .state-icon {
		color: var(--danger);
	}
	.info {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: 0.2rem;
	}
	.name,
	.status {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.name {
		font-weight: 600;
	}
	.status {
		color: var(--muted);
		font-size: 0.88rem;
	}
	.error .status {
		color: var(--danger);
	}
	.bar {
		height: 6px;
		border-radius: 999px;
		box-shadow: var(--inset);
		overflow: hidden;
	}
	.fill {
		display: block;
		height: 100%;
		background: var(--accent);
		border-radius: inherit;
		transition: width 0.2s linear;
	}
	.fill.indeterminate {
		width: 35% !important;
		animation: slide 1.2s ease-in-out infinite;
	}
	@keyframes slide {
		from {
			translate: -100% 0;
		}
		to {
			translate: 300% 0;
		}
	}
	li .icon-btn {
		flex: none;
		width: 2.25rem;
		height: 2.25rem;
	}
</style>
