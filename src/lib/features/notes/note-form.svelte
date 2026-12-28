<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';
	import { MAX_NOTE_LENGTH, MAX_RATING, type CookingNote } from '#lib/note.ts';
	import { cookingNotes } from './cooking-notes.svelte.ts';
	import Star from './star.svelte';

	interface Props {
		/** The note to change, or a new one that is still empty. */
		note: CookingNote;
		cancelLabel: string;
		onclose: () => void;
	}

	let { note, cancelLabel, onclose }: Props = $props();
	const t = $derived(messages[page.data.lang]);

	let rating = $state(untrack(() => note.rating));
	let text = $state(untrack(() => note.text ?? ''));
	let failed = $state(false);
	const uid = $props.id();

	function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		try {
			cookingNotes.save({ ...note, rating, text: text.trim() || null });
			onclose();
		} catch {
			failed = true;
		}
	}
</script>

<form {onsubmit} class="max-w-prose">
	<fieldset class="flex flex-wrap items-center">
		<legend class="sr-only">{t.rating}</legend>
		{#each { length: MAX_RATING }, index (index)}
			<label
				class="-ml-0.5 grid size-11 cursor-pointer place-items-center rounded-md text-ink first-of-type:-ml-2 hover:bg-shade has-focus-visible:outline-3 has-focus-visible:outline-ink"
			>
				<input
					type="radio"
					name="{uid}-rating"
					class="sr-only"
					aria-label={t.stars(index + 1)}
					value={index + 1}
					bind:group={rating}
				/>
				<Star filled={index < (rating ?? 0)} class="size-7" />
			</label>
		{/each}
		{#if rating}
			<button
				type="button"
				class="h-11 px-3 underline decoration-margin underline-offset-4 hover:text-ink"
				onclick={() => (rating = null)}
			>
				{t.clearRating}
			</button>
		{/if}
	</fieldset>
	<textarea
		bind:value={text}
		rows="3"
		maxlength={MAX_NOTE_LENGTH}
		aria-label={t.noteText}
		placeholder={t.noteHint}
		class="mt-3 w-full rounded-sm border-b-2 border-margin bg-shade px-4 py-3 text-lg placeholder:text-text placeholder:opacity-75"
	></textarea>
	{#if failed}
		<p class="mt-2" role="alert">{t.noteNotSaved}</p>
	{/if}
	<div class="mt-3 flex gap-3">
		<button
			type="submit"
			disabled={!rating && !text.trim()}
			class="h-11 rounded-md bg-ink px-5 font-bold text-paper enabled:hover:opacity-90 disabled:opacity-40"
		>
			{t.saveNote}
		</button>
		<button type="button" class="h-11 rounded-md bg-shade px-5 hover:bg-rule" onclick={onclose}>
			{cancelLabel}
		</button>
	</div>
</form>
