/** Reads the stream into memory, or stops and returns null once it passes `limit` bytes. */
export async function readLimited(
	stream: ReadableStream<Uint8Array> | null,
	limit: number
): Promise<Uint8Array<ArrayBuffer> | null> {
	if (!stream) return new Uint8Array();
	const chunks: Uint8Array[] = [];
	let size = 0;
	const reader = stream.getReader();
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > limit) {
			await reader.cancel();
			return null;
		}
		chunks.push(value);
	}

	const bytes = new Uint8Array(size);
	let offset = 0;
	for (const chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return bytes;
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
	return String.fromCharCode(...bytes.subarray(start, start + length));
}

/** The media type the file signature stands for, or null when it is not a supported format. */
export function imageType(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/webp' | null {
	if (ascii(bytes, 0, 8) === '\x89PNG\r\n\x1a\n') return 'image/png';
	if (ascii(bytes, 0, 3) === '\xff\xd8\xff') return 'image/jpeg';
	if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') return 'image/webp';
	return null;
}

export function isAnimated(bytes: Uint8Array): boolean {
	const type = imageType(bytes);
	if (type === 'image/webp') return ascii(bytes, 12, 4) === 'VP8X' && (bytes[20] & 0x02) !== 0;
	if (type !== 'image/png') return false;

	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	// A chunk is its data length, a 4-letter name, the data and a 4-byte checksum.
	for (let offset = 8; offset + 8 <= bytes.byteLength; offset += view.getUint32(offset) + 12) {
		const name = ascii(bytes, offset + 4, 4);
		if (name === 'acTL') return true;
		if (name === 'IDAT') return false;
	}
	return false;
}
