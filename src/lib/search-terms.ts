/** What someone typed with commas between, like the ingredients they have. Each counts once. */
export function searchTerms(query: string): string[] {
	const terms = query
		.split(',')
		.map((term) => term.trim())
		.filter(Boolean);
	return [...new Map(terms.map((term) => [term.toLocaleLowerCase(), term])).values()];
}
