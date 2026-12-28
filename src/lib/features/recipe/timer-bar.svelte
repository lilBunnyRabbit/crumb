<script lang="ts">
	import { formatLeft, timers } from './cook-timers.svelte.ts';

	const action = 'h-11 rounded-md border border-current px-4 hover:opacity-75';
</script>

{#if timers.list.length}
	<ul
		class="mx-auto max-h-[45dvh] max-w-3xl space-y-2 overflow-y-auto print:hidden"
		aria-label="Timers"
	>
		{#each timers.list as timer (timer.id)}
			<li
				class={[
					'overflow-hidden rounded-md border border-rule shadow-card',
					timers.isDone(timer) ? 'bg-ink text-paper' : 'bg-paper'
				]}
			>
				<div class="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3">
					{#if timers.isDone(timer)}
						<strong class="text-2xl" role="alert">Time’s up</strong>
					{:else}
						<strong
							class={['min-w-24 text-3xl tabular-nums', timer.pausedLeft !== null && 'opacity-60']}
							role="timer"
						>
							{formatLeft(timers.left(timer))}
						</strong>
					{/if}
					<a href={timer.href} class="min-w-32 flex-1 leading-snug hover:underline">
						<span class="block font-bold">{timer.name}</span>
						<span class="block text-sm">{timer.detail}</span>
					</a>
					<div class="flex gap-2">
						{#if !timers.isDone(timer)}
							<button type="button" class={action} onclick={() => timers.togglePause(timer)}>
								{timer.pausedLeft === null ? 'Pause' : 'Resume'}
							</button>
						{/if}
						<button type="button" class={action} onclick={() => timers.addMinute(timer)}>
							+1 min
						</button>
						<button type="button" class={action} onclick={() => timers.cancel(timer.id)}>
							{timers.isDone(timer) ? 'Stop' : 'Cancel'}
						</button>
					</div>
				</div>
				{#if !timers.isDone(timer)}
					<div
						class="h-1 origin-left bg-ink"
						style:transform="scaleX({timers.left(timer) / timer.duration})"
					></div>
				{/if}
			</li>
		{/each}
	</ul>
{/if}
