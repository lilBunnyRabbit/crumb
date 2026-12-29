<script lang="ts">
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';
	import Dropdown from './dropdown.svelte';
	import type { RecipeVersion } from '#lib/version.ts';

	interface Props {
		/** Newest first. */
		versions: RecipeVersion[];
		/** The one on this page. */
		shown: number;
		hrefOf: (version: number) => string;
	}

	let { versions, shown, hrefOf }: Props = $props();
	const t = $derived(messages[page.data.lang]);
	const newest = $derived(versions[0].version);
	const older = $derived(shown !== newest);
</script>

{#snippet about({ version, change, since }: RecipeVersion)}
	<span class="flex items-baseline justify-between gap-4">
		<strong class="text-ink">{t.version(version)}</strong>
		<span class="text-sm">{version === newest ? t.newestVersion : t.date(since)}</span>
	</span>
	<span class="mt-1 block leading-normal text-pretty">
		{change ? (change[page.data.lang] ?? change.en) : t.firstVersion}
	</span>
{/snippet}

<div class="mb-4 print:hidden">
	<div class="flex flex-wrap items-center gap-x-4">
		<Dropdown
			triggerClass={[
				'flex h-11 items-center gap-2 rounded-md pr-3 pl-4',
				older ? 'bg-ink font-bold text-paper hover:opacity-90' : 'bg-shade hover:bg-rule'
			]}
			panelClass="left-0 w-[calc(100vw-2.5rem)] max-w-sm"
		>
			{#snippet trigger()}
				{older ? t.olderVersion(shown) : t.version(shown)}
				<svg
					viewBox="0 0 24 24"
					class="size-4"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="m6 9 6 6 6-6" />
				</svg>
			{/snippet}
			<ol class="space-y-1">
				{#each versions as entry (entry.version)}
					<li>
						{#if entry.version === shown}
							<span aria-current="page" class="block rounded-sm bg-shade px-4 py-3">
								{@render about(entry)}
							</span>
						{:else}
							<a href={hrefOf(entry.version)} class="block rounded-sm px-4 py-3 hover:bg-shade">
								{@render about(entry)}
							</a>
						{/if}
					</li>
				{/each}
			</ol>
		</Dropdown>
		{#if older}
			<a
				href={hrefOf(newest)}
				class="grid h-11 place-items-center underline decoration-margin underline-offset-4 hover:text-ink"
			>
				{t.openNewest}
			</a>
		{/if}
	</div>
</div>
