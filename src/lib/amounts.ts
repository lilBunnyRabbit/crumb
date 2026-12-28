export const UnitSystem = { WRITTEN: 'written', METRIC: 'metric', IMPERIAL: 'imperial' } as const;
export type UnitSystem = (typeof UnitSystem)[keyof typeof UnitSystem];

export interface Amount {
	/** One number, two for a range such as 2-3, none for words such as "a handful". */
	values: number[];
	text: string;
	unit: string;
	/** The same for any number of servings. */
	fixed: boolean;
}

type Measure = 'mass' | 'volume';

interface Unit {
	measure: Measure;
	system: typeof UnitSystem.METRIC | typeof UnitSystem.IMPERIAL;
	/** Size in grams or millilitres. */
	size: number;
	names: string[];
}

const POUND = 453.59237;
const CUP = 236.5882365;

const UNITS: Unit[] = [
	{ measure: 'mass', system: 'metric', size: 0.001, names: ['mg'] },
	{ measure: 'mass', system: 'metric', size: 1, names: ['g', 'gr', 'gram', 'grams'] },
	{ measure: 'mass', system: 'metric', size: 1000, names: ['kg', 'kilogram', 'kilograms'] },
	{ measure: 'mass', system: 'imperial', size: POUND / 16, names: ['oz', 'ounce', 'ounces'] },
	{ measure: 'mass', system: 'imperial', size: POUND, names: ['lb', 'lbs', 'pound', 'pounds'] },
	{
		measure: 'volume',
		system: 'metric',
		size: 1,
		names: ['ml', 'millilitre', 'millilitres', 'milliliter', 'milliliters']
	},
	{ measure: 'volume', system: 'metric', size: 10, names: ['cl'] },
	{ measure: 'volume', system: 'metric', size: 100, names: ['dl'] },
	{
		measure: 'volume',
		system: 'metric',
		size: 1000,
		names: ['l', 'litre', 'litres', 'liter', 'liters']
	},
	{
		measure: 'volume',
		system: 'imperial',
		size: CUP / 48,
		names: ['tsp', 'teaspoon', 'teaspoons']
	},
	{
		measure: 'volume',
		system: 'imperial',
		size: CUP / 16,
		names: ['tbsp', 'tablespoon', 'tablespoons']
	},
	{
		measure: 'volume',
		system: 'imperial',
		size: CUP / 8,
		names: ['fl oz', 'fluid ounce', 'fluid ounces']
	},
	{ measure: 'volume', system: 'imperial', size: CUP, names: ['cup', 'cups'] },
	{ measure: 'volume', system: 'imperial', size: CUP * 2, names: ['pt', 'pint', 'pints'] },
	{ measure: 'volume', system: 'imperial', size: CUP * 4, names: ['qt', 'quart', 'quarts'] }
];

const UNIT_BY_NAME = new Map(UNITS.flatMap((unit) => unit.names.map((name) => [name, unit])));

function knownUnit(unit: string): Unit | undefined {
	return UNIT_BY_NAME.get(unit.trim().toLowerCase().replace(/\.$/, ''));
}

/** One name for every spelling of a unit: `teaspoons` is `tsp`. Units it does not know stay as written. */
export function unitName(unit: string): string {
	return knownUnit(unit)?.names[0] ?? unit;
}

interface Target {
	unit: string;
	from: number;
}

// Largest first, so 1500 g reads as 1.5 kg. Under the smallest, the amount stays in its own unit.
const TARGETS: Record<Unit['system'], Record<Measure, Target[]>> = {
	metric: {
		mass: [
			{ unit: 'kg', from: 1 },
			{ unit: 'g', from: 0 }
		],
		volume: [
			{ unit: 'l', from: 1 },
			{ unit: 'ml', from: 0 }
		]
	},
	imperial: {
		mass: [
			{ unit: 'lb', from: 1 },
			{ unit: 'oz', from: 0.1 }
		],
		volume: [
			{ unit: 'cup', from: 0.25 },
			{ unit: 'tbsp', from: 1 },
			{ unit: 'tsp', from: 0 }
		]
	}
};

const FRACTIONS: [number, string][] = [
	[1 / 8, '⅛'],
	[1 / 4, '¼'],
	[1 / 3, '⅓'],
	[3 / 8, '⅜'],
	[1 / 2, '½'],
	[5 / 8, '⅝'],
	[2 / 3, '⅔'],
	[3 / 4, '¾'],
	[7 / 8, '⅞']
];

/** Metric amounts read as decimals (1.5 kg); counts, spoons and cups read as kitchen fractions (1½ cup). */
export function formatQuantity(value: number, unit: string): string {
	const metric = knownUnit(unit)?.system === UnitSystem.METRIC;
	if (value >= 100) return String(Math.round(value));
	if (value >= 10) return String(Number(value.toFixed(metric ? 0 : 1)));
	if (!metric) {
		const whole = Math.floor(value);
		const rest = value - whole;
		if (whole > 0 && rest < 0.02) return String(whole);
		if (rest > 0.98) return String(whole + 1);
		const fraction = FRACTIONS.find(([part]) => Math.abs(part - rest) < 0.02);
		if (fraction) return `${whole || ''}${fraction[1]}`;
	}
	return String(Number(value >= 0.01 ? value.toFixed(value >= 1 ? 1 : 2) : value.toPrecision(1)));
}

function withValues(amount: Amount, values: number[], unit: string): Amount {
	const text = values.map((value) => formatQuantity(value, unit)).join('–');
	return { ...amount, values, unit, text };
}

function scale(amount: Amount, factor: number): Amount {
	if (amount.fixed || factor === 1 || !amount.values.length) return amount;
	return withValues(
		amount,
		amount.values.map((value) => value * factor),
		amount.unit
	);
}

function convert(amount: Amount, system: UnitSystem): Amount {
	const source = knownUnit(amount.unit);
	if (system === UnitSystem.WRITTEN || !source || source.system === system) return amount;
	// Metric kitchens measure with spoons too; 5 ml of baking powder reads worse than 1 tsp.
	if (system === UnitSystem.METRIC && /^t/i.test(amount.unit.trim())) return amount;
	for (const { unit, from } of TARGETS[system][source.measure]) {
		const ratio = source.size / knownUnit(unit)!.size;
		const values = amount.values.map((value) => value * ratio);
		if (values.length && values[0] >= from) return withValues(amount, values, unit);
	}
	return amount;
}

export function adjust(amount: Amount, factor: number, system: UnitSystem): Amount {
	return convert(scale(amount, factor), system);
}

/** Adds up single amounts. The smaller unit wins, so 1 kg and 50 g are 1050 g. Units that do not fit together stay apart. */
export function addAmounts(amounts: Amount[]): Amount[] {
	const sums: Amount[] = [];
	for (const amount of amounts) {
		const unit = knownUnit(amount.unit);
		const index = sums.findIndex((sum) => {
			const other = knownUnit(sum.unit);
			if (!unit || !other) return sum.unit.toLowerCase() === amount.unit.toLowerCase();
			return unit.measure === other.measure && unit.system === other.system;
		});
		if (index < 0) {
			sums.push(amount);
			continue;
		}
		const sum = sums[index];
		const [size, sumSize] = [unit?.size ?? 1, knownUnit(sum.unit)?.size ?? 1];
		const smaller = size < sumSize ? amount : sum;
		const total = (sum.values[0] * sumSize + amount.values[0] * size) / Math.min(size, sumSize);
		sums[index] = withValues(sum, [total], smaller.unit);
	}
	return sums;
}

export function formatAmount({ text, unit }: Amount): string {
	return [text, unit].filter(Boolean).join(' ');
}

export function parseNumber(text: string): number | null {
	const mixed = /^(?:(\d+)\s+)?(\d+)\s*\/\s*([1-9]\d*)$/.exec(text);
	if (mixed) return Number(mixed[1] ?? 0) + Number(mixed[2]) / Number(mixed[3]);
	return /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : null;
}

/** Cooklang's amount: `80%g`, `2-3%cloves`, `1/2%tsp`, `a handful`, and `=1%pinch` for a fixed one. */
export function parseAmount(raw: string): Amount | null {
	const [quantity, unit = ''] = raw.split('%').map((part) => part.trim());
	const fixed = quantity.startsWith('=');
	const text = fixed ? quantity.slice(1).trim() : quantity;
	if (!text && !unit) return null;
	const numbers = text.split(/\s*[-–]\s*/).map(parseNumber);
	const values = numbers.length <= 2 ? numbers.filter((value) => value !== null) : [];
	const amount = { values: [], text, unit, fixed };
	return values.length === numbers.length ? withValues(amount, values, unit) : amount;
}
