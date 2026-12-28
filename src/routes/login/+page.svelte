<script lang="ts">
	import LoginForm from '#lib/features/notes/login-form.svelte';
	import { messages } from '#lib/messages.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(messages[data.lang]);
</script>

<svelte:head>
	<title>{t.logIn}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<LoginForm />
