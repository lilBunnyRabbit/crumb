<script lang="ts">
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';
	import { MAX_RATING, type CookingNote } from '#lib/note.ts';
	import { cookingNotes } from './cooking-notes.svelte.ts';
	import NoteForm from './note-form.svelte';
	import Star from './star.svelte';

	interface Props {
		recipeId: string;
		/** How many the recipe has. With one there is no need to tell which. */
		versionCount: number;
		newNote: () => CookingNote;
	}

	let { recipeId, versionCount, newNote }: Props = $props();
	const t = $derived(messages[page.data.lang]);
	const notes = $derived(cookingNotes.of(recipeId));
	const date = $derived(new Intl.DateTimeFormat(page.data.lang, { dateStyle: 'long' }));

	let editing = $state.raw<CookingNote | null>(null);
	const adding = $derived(editing !== null && !notes.some(({ id }) => id === editing?.id));

	const textButton = 'h-11 underline decoration-margin underline-offset-4 hover:text-ink';

	function remove(note: CookingNote) {
		if (confirm(t.deleteNoteQuestion)) cookingNotes.remove(note.id);
	}
</script>

{#snippet form(note: CookingNote)}
	<NoteForm {note} cancelLabel={t.cancel} onclose={() => (editing = null)} />
{/snippet}

<section class="print:hidden">
	<h2 class="font-display text-xl leading-loose text-ink">{t.myNotes}</h2>
	<p>{t.onlyYouSee}</p>
	{#if cookingNotes.expired}
		<p class="mt-3 max-w-prose rounded-sm bg-shade px-5 py-4">
			{t.loginRanOut}
			<a href="/login" class="font-bold text-ink underline underline-offset-4">{t.logIn}</a>
		</p>
	{/if}
	{#if notes.length}
		<ul class="mt-4 max-w-prose">
			{#each notes as note (note.id)}
				<li class="border-b border-rule py-4">
					{#if editing?.id === note.id}
						{@render form(note)}
					{:else}
						{#if note.rating}
							<p class="mb-1 flex text-ink" role="img" aria-label={t.stars(note.rating)}>
								{#each { length: MAX_RATING }, index (index)}
									<Star filled={index < note.rating} />
								{/each}
							</p>
						{/if}
						{#if note.text}
							<p class="text-lg leading-relaxed wrap-break-word whitespace-pre-line">{note.text}</p>
						{/if}
						<div class="flex flex-wrap items-center gap-x-5">
							<p>
								{date.format(new Date(note.cookedAt))}, {t.servings(
									note.servings
								)}{#if versionCount > 1 && note.version}, {t.inVersion(
										note.version
									)}{/if}{#if cookingNotes.isUnsent(note.id)}.
									{t.notSentYet}{/if}
							</p>
							<button type="button" class={textButton} onclick={() => (editing = note)}>
								{t.edit}
							</button>
							<button type="button" class={textButton} onclick={() => remove(note)}>
								{t.delete}
							</button>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
	<div class="mt-4">
		{#if adding && editing}
			{@render form(editing)}
		{:else if !editing}
			<button
				type="button"
				class="h-11 rounded-md border border-ink px-5 text-ink hover:bg-shade"
				onclick={() => (editing = newNote())}
			>
				{t.addNote}
			</button>
		{/if}
	</div>
</section>
