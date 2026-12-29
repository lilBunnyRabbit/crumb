export class RecipeValidationError extends Error {}

/** The longest each text may be, the same in every language. */
export const MAX_LENGTH = {
	title: 200,
	description: 1000,
	imageAlt: 500,
	photoAlt: 500,
	time: 60,
	equipment: 200,
	notes: 5000,
	sectionName: 200,
	ingredientName: 200,
	ingredientNote: 300,
	step: 2000,
	versionChange: 200
} as const;

export function fail(path: string, expected: string): never {
	throw new RecipeValidationError(`${path}: expected ${expected}`);
}

export function object(
	value: unknown,
	path: string,
	keys: readonly string[]
): Record<string, unknown> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(path, 'an object');
	const unknown = Object.keys(value).find((key) => !keys.includes(key));
	if (unknown) throw new RecipeValidationError(`${path}: unknown field "${unknown}"`);
	return value as Record<string, unknown>;
}

export function text(value: unknown, path: string, max: number): string {
	if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
		fail(path, `non-empty text up to ${max} characters`);
	}
	return value.trim();
}

export function optionalText(value: unknown, path: string, max: number): string | null {
	return value === undefined || value === null ? null : text(value, path, max);
}

export function list<T>(
	value: unknown,
	path: string,
	min: number,
	parse: (item: unknown, path: string) => T
): T[] {
	if (!Array.isArray(value) || value.length < min || value.length > 100) {
		fail(path, `a list of ${min} to 100 items`);
	}
	return value.map((item, index) => parse(item, `${path}[${index}]`));
}
