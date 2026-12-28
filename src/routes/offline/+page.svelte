<script lang="ts">
	import { messages } from '#lib/messages.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(messages[data.lang]);
</script>

<svelte:head>
	<title>{t.noConnection}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<!-- The service worker shows this in place of a page that is not saved, at the address of that page. -->
<main class="mx-auto max-w-xl px-5 pt-14 pb-10 sm:px-8 sm:pt-20">
	<div class="rounded-sm bg-paper px-6 pt-6 pb-8 shadow-card sm:px-10">
		<h1 class="border-b-2 border-margin pb-3 font-display text-2xl leading-loose text-ink">
			{t.noConnection}
		</h1>
		<p class="mt-5 text-lg leading-relaxed text-pretty">{t.pageNotSaved}</p>
		<div class="mt-6 flex flex-wrap items-center gap-3">
			<a
				href="/"
				class="grid h-11 place-items-center rounded-md border border-ink px-5 text-ink hover:bg-shade"
			>
				{t.allRecipes}
			</a>
			<button
				type="button"
				class="h-11 px-2 underline decoration-margin underline-offset-4 hover:text-ink"
				onclick={() => location.reload()}
			>
				{t.tryAgain}
			</button>
		</div>
	</div>
</main>
