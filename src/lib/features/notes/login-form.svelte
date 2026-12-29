<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import MessageCard from '#lib/features/message/message-card.svelte';
	import { messages } from '#lib/messages.ts';
	import { cookingNotes } from './cooking-notes.svelte.ts';

	const t = $derived(messages[page.data.lang]);
	const loggedIn = $derived(cookingNotes.loggedIn && !cookingNotes.expired);

	let password = $state('');
	let problem = $state('');
	let busy = $state(false);

	const button =
		'h-11 rounded-md bg-ink px-5 font-bold text-paper enabled:hover:opacity-90 disabled:opacity-40';

	async function logIn(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		problem = '';
		const status = await cookingNotes.logIn(password).catch(() => 0);
		busy = false;
		if (status === 204) await goto('/');
		else if (status === 401) problem = t.wrongPassword;
		else problem = status === 429 ? t.tooManyTries : t.loginFailed;
	}

	async function logOut() {
		busy = true;
		problem = (await cookingNotes.logOut()) ? '' : t.logoutFailed;
		busy = false;
	}
</script>

<MessageCard
	heading={loggedIn ? t.loggedIn : t.logIn}
	text={loggedIn ? t.loggedInHelp : t.loginHelp}
>
	{#if loggedIn}
		<button type="button" class={button} disabled={busy} onclick={logOut}>{t.logOut}</button>
	{:else}
		<!-- Post, so a password sent before the page is ready never ends up in the address. -->
		<form method="post" onsubmit={logIn} class="order-first flex w-full flex-wrap gap-3">
			<input type="text" name="username" value="crumb" autocomplete="username" hidden />
			<input
				type="password"
				name="password"
				bind:value={password}
				required
				autocomplete="current-password"
				aria-label={t.password}
				placeholder={t.password}
				class="h-11 min-w-0 flex-1 rounded-sm border-b-2 border-margin bg-shade px-4 text-lg placeholder:text-text placeholder:opacity-75"
			/>
			<button type="submit" class={button} disabled={busy}>{t.logIn}</button>
		</form>
	{/if}
	{#if problem}
		<p class="order-first w-full" role="alert">{problem}</p>
	{/if}
</MessageCard>
