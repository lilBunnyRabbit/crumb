<script lang="ts">
	import { adjust, formatAmount, type Amount, type UnitSystem } from '#lib/amounts.ts';
	import { parseStep, timerMs } from '#lib/steps.ts';

	interface Props {
		step: string;
		factor: number;
		system: UnitSystem;
		ontimer?: (time: Amount) => void;
	}

	let { step, factor, system, ontimer }: Props = $props();
	const parts = $derived(parseStep(step));
</script>

<!-- Kept on one line: the text parts carry their own spaces, and any added here would show. -->
<!-- prettier-ignore -->
{#each parts as part, index (index)}{#if part.kind === 'text'}{part.text}{:else if part.kind === 'ingredient'}<strong>{#if part.amount}<span class="whitespace-nowrap text-ink">{formatAmount(adjust(part.amount, factor, system))}</span>{' '}{/if}{part.name}</strong>{:else if part.kind === 'tool' || !part.amount}{part.name}{:else}{part.name ? `${part.name} ` : ''}{#if ontimer && timerMs(part.amount)}<button type="button" class="font-bold whitespace-nowrap underline decoration-ink decoration-2 underline-offset-4 hover:text-ink print:no-underline" title="Start a timer" onclick={() => part.amount && ontimer(part.amount)}>{formatAmount(part.amount)}</button>{:else}{formatAmount(part.amount)}{/if}{/if}{/each}
