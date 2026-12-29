import { LANGUAGES, type TranslationLanguage } from './language.ts';
import { MAX_LENGTH, object, optionalText, text } from './validation.ts';

/** What is different from the version before, in a few words. */
export type VersionChange = { en: string } & Partial<Record<TranslationLanguage, string>>;

/** A recipe as it was cooked for a while. Small fixes, such as a typo, stay within one version. */
export interface RecipeVersion {
	version: number;
	/** Null for the first version. */
	change: VersionChange | null;
	since: string;
}

/** Null when an edit does not start a new version. */
export function parseNewVersion(value: unknown): VersionChange | null {
	if (value == null) return null;
	const input = object(value, 'newVersion', [...LANGUAGES]);
	const sl = optionalText(input.sl, 'newVersion.sl', MAX_LENGTH.versionChange);
	return { en: text(input.en, 'newVersion.en', MAX_LENGTH.versionChange), ...(sl && { sl }) };
}
