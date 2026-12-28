<script lang="ts">
	import { adjust, formatAmount, type UnitSystem } from '#lib/amounts.ts';
	import { parseStep } from '#lib/steps.ts';

	interface Props {
		step: string;
		factor: number;
		system: UnitSystem;
	}

	let { step, factor, system }: Props = $props();
	const parts = $derived(parseStep(step));
</script>

<!-- Kept on one line: the text parts carry their own spaces, and any added here would show. -->
<!-- prettier-ignore -->
{#each parts as part, index (index)}{#if part.kind === 'text'}{part.text}{:else if part.kind === 'ingredient'}<strong class="font-semibold text-ingredient">{#if part.amount}<span class="whitespace-nowrap">{formatAmount(adjust(part.amount, factor, system))}</span>{' '}{/if}{part.name}</strong>{:else if part.kind === 'tool'}<span class="font-medium text-tool">{part.name}</span>{:else}<span class="font-medium text-time">{[part.name, part.amount && formatAmount(part.amount)].filter(Boolean).join(' ')}</span>{/if}{/each}
