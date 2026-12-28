<script lang="ts">
	import MessageCard from '#lib/features/message/message-card.svelte';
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
<MessageCard heading={t.noConnection} text={t.pageNotSaved}>
	<button
		type="button"
		class="h-11 px-2 underline decoration-margin underline-offset-4 hover:text-ink"
		onclick={() => location.reload()}
	>
		{t.tryAgain}
	</button>
</MessageCard>
