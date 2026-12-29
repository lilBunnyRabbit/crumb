<script lang="ts">
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';
	import type { RecipeVersion } from '#lib/version.ts';
	import Expandable from './expandable.svelte';

	interface Props {
		/** Newest first. */
		versions: RecipeVersion[];
		/** The one on this page. */
		shown: number;
		hrefOf: (version: number) => string;
	}

	let { versions, shown, hrefOf }: Props = $props();
	const t = $derived(messages[page.data.lang]);
</script>

<Expandable label={t.versions(versions.length)} class="mt-2 max-w-prose print:hidden">
	<ol class="mt-2">
		{#each versions as { version, change, since }, index (version)}
			<li class="border-b border-rule">
				<a
					href={hrefOf(version)}
					aria-current={version === shown ? 'page' : undefined}
					class="group/version block py-3 text-lg leading-relaxed hover:text-ink"
				>
					<span
						class="block underline decoration-margin underline-offset-4 group-aria-[current]/version:font-bold group-aria-[current]/version:text-ink group-aria-[current]/version:no-underline"
					>
						{change ? (change[page.data.lang] ?? change.en) : t.firstVersion}
					</span>
					<span class="block text-base">
						{t.version(version)}, {t.date(since)}{index === 0 ? `, ${t.newestVersion}` : ''}
					</span>
				</a>
			</li>
		{/each}
	</ol>
</Expandable>
