<script lang="ts">
	// "Title Font" and a sample of each font, under the colour slider in the theme menu.
	import { TITLE_FONTS, titleFont } from '#lib/title-font.svelte.ts';
</script>

<div class="font-picker">
	<div class="row">
		<h2>Title Font</h2>
		<span class="name">{titleFont.current.label}</span>
	</div>
	<div class="fonts" role="group" aria-label="Title font">
		{#each TITLE_FONTS as f (f.key)}
			<button
				aria-label={f.label}
				title={f.label}
				aria-pressed={titleFont.key === f.key}
				style:font-family="var(--font-{f.key})"
				onclick={() => titleFont.set(f.key)}
			>
				Aa
			</button>
		{/each}
	</div>
</div>

<style>
	.font-picker {
		display: grid;
		gap: 0.7rem;
		margin-top: 1.1rem;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	/* Matches "Theme Color" (HuePicker). */
	h2 {
		position: relative;
		flex: 1;
		padding-left: 0.75rem;
		font-family: var(--font-body);
		font-size: 1rem;
		font-weight: 700;
	}
	h2::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.2em;
		bottom: 0.2em;
		width: 4px;
		border-radius: 4px;
		background: var(--accent);
	}
	.name {
		color: var(--muted);
		font-size: 0.85rem;
		font-weight: 600;
	}
	.fonts {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.6rem;
	}
	button {
		height: 2.5rem;
		padding: 0;
		border: 0;
		border-radius: 12px;
		background: var(--surface);
		box-shadow: var(--raise-sm);
		color: var(--text);
		font-size: 1.2rem;
		line-height: 1;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		color: var(--accent);
		box-shadow: var(--inset);
	}
</style>
