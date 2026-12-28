import { expect, it } from 'vitest';
import { searchTerms } from './search-terms.ts';

it.each([
	['', []],
	[' , ', []],
	['pistachio cake', ['pistachio cake']],
	['chicken,', ['chicken']],
	['chicken, leek ,cream', ['chicken', 'leek', 'cream']],
	['por, POR, čili', ['POR', 'čili']]
])('reads %j as %j', (query, terms) => {
	expect(searchTerms(query)).toEqual(terms);
});
