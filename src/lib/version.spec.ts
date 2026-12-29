import { expect, it } from 'vitest';
import { parseNewVersion } from './version.ts';

it('starts no version for an edit that does not name one', () => {
	expect([parseNewVersion(undefined), parseNewVersion(null)]).toEqual([null, null]);
});

it('reads what changed, with or without Slovenian', () => {
	expect(parseNewVersion({ en: ' Less sugar ' })).toEqual({ en: 'Less sugar' });
	expect(parseNewVersion({ en: 'Less sugar', sl: 'Manj sladkorja' })).toEqual({
		en: 'Less sugar',
		sl: 'Manj sladkorja'
	});
});

it.each([
	['newVersion: expected an object', 'Less sugar'],
	['newVersion.en', { sl: 'Manj sladkorja' }],
	['newVersion.en', { en: 'x'.repeat(201) }],
	['unknown field "de"', { en: 'Less sugar', de: 'Weniger Zucker' }]
])('names what is wrong: %s', (message, input) => {
	expect(() => parseNewVersion(input)).toThrow(message);
});
