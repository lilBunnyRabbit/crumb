<script lang="ts">
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';
	import type { PhotoRole, RecipeImages } from '#lib/recipe.ts';

	interface Props {
		photos: { imageId: string; alt: string; role?: PhotoRole }[];
		images: RecipeImages;
		/** The tallest a photo gets, in rem. Diagrams get more, to keep their labels readable. */
		maxHeight?: number;
		class?: string;
	}

	let { photos, images, maxHeight = 16, class: className }: Props = $props();
	const t = $derived(messages[page.data.lang]);
	const shown = $derived(
		photos.flatMap(({ imageId, alt, role }) => {
			const image = images[imageId];
			if (!image) return [];
			const height = role === 'instruction' ? 36 : maxHeight;
			const width = `min(100%, ${image.width}px, ${(image.width / image.height) * height}rem)`;
			return [{ image, alt, width }];
		})
	);
</script>

{#if shown.length}
	<div class={['flex flex-wrap items-start gap-6 print:gap-4', className]}>
		{#each shown as { image, alt, width }, index (`${index} ${image.url}`)}
			<a
				href={image.url}
				target="_blank"
				title={t.openPhoto}
				class="break-inside-avoid"
				style:width
			>
				<img
					src={image.url}
					{alt}
					width={image.width}
					height={image.height}
					class="w-full rounded-sm shadow-card"
				/>
			</a>
		{/each}
	</div>
{/if}
