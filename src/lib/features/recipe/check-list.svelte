<script lang="ts">
	import type { CookProgress } from './cook-progress.svelte.ts';

	interface Item {
		id: string;
		amount: string;
		name: string;
		note: string | null;
	}

	interface Props {
		items: Item[];
		progress: CookProgress;
	}

	let { items, progress }: Props = $props();
</script>

<ul
	class="grid grid-cols-[auto_fit-content(9rem)_1fr] content-start gap-x-3 print:grid-cols-[fit-content(9rem)_1fr]"
>
	{#each items as { id, amount, name, note } (id)}
		<li class="col-span-full grid break-inside-avoid grid-cols-subgrid border-b border-rule">
			<label
				class="group col-span-full grid cursor-pointer grid-cols-subgrid py-2.5 leading-normal has-focus-visible:outline-3 has-focus-visible:outline-ink print:py-2"
			>
				<input
					type="checkbox"
					checked={progress.isTicked(id)}
					onchange={() => progress.toggleTick(id)}
					class="mt-0.5 size-5 shrink-0 cursor-pointer accent-ink outline-none print:hidden"
				/>
				<strong class="text-ink">{amount}</strong>
				<span class="min-w-0">
					<span class="group-has-checked:line-through">{name}</span>
					{#if note}
						<span class="block text-sm opacity-80">{note}</span>
					{/if}
				</span>
			</label>
		</li>
	{/each}
</ul>
