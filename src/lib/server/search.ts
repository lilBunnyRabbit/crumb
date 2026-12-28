/** D1 refuses a longer LIKE pattern, counted in bytes. */
const MAX_PATTERN_BYTES = 50;

/** A LIKE pattern for text that contains the query. A long query is cut after the last letter that fits. */
export function containsPattern(query: string): string {
	const encoder = new TextEncoder();
	let pattern = '%';
	let bytes = 2;
	for (const letter of query.normalize('NFC').trim()) {
		const escaped = letter.replace(/[\\%_]/, '\\$&');
		bytes += encoder.encode(escaped).length;
		if (bytes > MAX_PATTERN_BYTES) break;
		pattern += escaped;
	}
	return `${pattern}%`;
}
