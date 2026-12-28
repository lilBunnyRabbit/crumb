import { UnitSystem } from '#lib/amounts.ts';

const STORAGE_KEY = 'crumb:progress';
const KEEP_FOR = 12 * 60 * 60_000;

interface Progress {
	/** Null as long as the recipe is cooked for the servings it is written for. */
	servings: number | null;
	system: UnitSystem;
	step: number;
	/** IDs of the ingredients that are ticked off. */
	ticked: string[];
	changedAt: number;
}

const untouched = (): Progress => ({
	servings: null,
	system: UnitSystem.WRITTEN,
	step: 0,
	ticked: [],
	changedAt: 0
});

function readAll(): Record<string, Progress> {
	try {
		const all: [string, Progress][] = Object.entries(
			JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
		);
		return Object.fromEntries(all.filter(([, { changedAt }]) => Date.now() - changedAt < KEEP_FOR));
	} catch {
		return {};
	}
}

/** Where someone is in a recipe. It outlives the page, so a timer or another recipe does not lose it. */
export class CookProgress {
	private current = $state(untouched());

	constructor(
		private readonly slug: string,
		private readonly writtenServings: number
	) {}

	load(stepCount: number): void {
		const saved = readAll()[this.slug];
		// The recipe can have fewer steps than when this was saved.
		if (saved) this.current = { ...saved, step: Math.max(0, Math.min(saved.step, stepCount - 1)) };
	}

	get servings(): number {
		return this.current.servings ?? this.writtenServings;
	}
	set servings(servings: number) {
		this.change({ servings: servings === this.writtenServings ? null : servings });
	}

	get system(): UnitSystem {
		return this.current.system;
	}
	set system(system: UnitSystem) {
		this.change({ system });
	}

	get step(): number {
		return this.current.step;
	}
	set step(step: number) {
		this.change({ step });
	}

	get started(): boolean {
		const { servings, system, step, ticked } = this.current;
		return servings !== null || system !== UnitSystem.WRITTEN || step > 0 || ticked.length > 0;
	}

	isTicked(id: string): boolean {
		return this.current.ticked.includes(id);
	}

	toggleTick(id: string): void {
		const { ticked } = this.current;
		this.change({
			ticked: this.isTicked(id) ? ticked.filter((other) => other !== id) : [...ticked, id]
		});
	}

	startOver(): void {
		this.change(untouched());
	}

	private change(changes: Partial<Progress>): void {
		this.current = { ...this.current, ...changes, changedAt: Date.now() };
		const { [this.slug]: _, ...others } = readAll();
		const all = this.started ? { ...others, [this.slug]: this.current } : others;
		localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
	}
}
