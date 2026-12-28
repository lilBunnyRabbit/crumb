<script lang="ts">
	import { page } from '$app/state';
	import MessageCard from '#lib/features/message/message-card.svelte';
	import { messages } from '#lib/messages.ts';

	const t = $derived(messages[page.data.lang ?? 'en']);
	const missing = $derived(page.status === 404);
	const heading = $derived(
		missing ? (page.params.slug ? t.recipeNotFound : t.pageNotFound) : t.somethingWrong
	);
</script>

<svelte:head>
	<title>{heading}</title>
</svelte:head>

<MessageCard {heading} text={missing ? t.notFoundHelp : t.somethingWrongHelp} />
