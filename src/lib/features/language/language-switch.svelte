<script lang="ts">
	import { page } from '$app/state';
	import type { Language } from '#lib/language.ts';
	import { messages } from '#lib/messages.ts';

	interface Props {
		languages: readonly Language[];
	}

	let { languages }: Props = $props();
	const others = $derived(languages.filter((language) => language !== page.data.lang));

	function href(language: Language): string {
		const params = new URLSearchParams(page.url.search);
		params.set('lang', language);
		return `?${params}`;
	}
</script>

<!-- Not preloaded: loading the link is what makes the device remember the language. -->
{#each others as language (language)}
	<a
		href={href(language)}
		lang={language}
		hreflang={language}
		data-sveltekit-preload-data="false"
		data-sveltekit-reset="false"
		data-sveltekit-replacestate
		class="grid h-11 place-items-center px-2 underline decoration-margin underline-offset-4 hover:text-ink print:hidden"
	>
		{messages[language].languageName}
	</a>
{/each}
