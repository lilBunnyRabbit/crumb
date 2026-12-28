<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';

	interface Props {
		heading: string;
		text: string;
		/** More ways on, after the link to all recipes. */
		children?: Snippet;
	}

	let { heading, text, children }: Props = $props();
	const t = $derived(messages[page.data.lang ?? 'en']);
</script>

<main class="mx-auto max-w-xl px-5 pt-14 pb-10 sm:px-8 sm:pt-20">
	<div class="rounded-sm bg-paper px-6 pt-6 pb-8 shadow-card sm:px-10">
		<h1 class="border-b-2 border-margin pb-3 font-display text-2xl leading-loose text-ink">
			{heading}
		</h1>
		<p class="mt-5 text-lg leading-relaxed text-pretty">{text}</p>
		<div class="mt-6 flex flex-wrap items-center gap-3">
			<a
				href="/"
				class="grid h-11 place-items-center rounded-md border border-ink px-5 text-ink hover:bg-shade"
			>
				{t.allRecipes}
			</a>
			{@render children?.()}
		</div>
	</div>
</main>
