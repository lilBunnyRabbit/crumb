import { expect, it } from 'vitest';
import { imageType, isAnimated, readLimited } from './image-bytes.ts';

function bytes(...parts: (string | number[])[]): Uint8Array {
	return new Uint8Array(
		parts.flatMap((part) =>
			typeof part === 'string' ? [...part].map((char) => char.charCodeAt(0)) : part
		)
	);
}

function chunk(name: string, length: number): (string | number[])[] {
	return [[0, 0, 0, length], name, new Array<number>(length + 4).fill(0)];
}

const PNG = '\x89PNG\r\n\x1a\n';
const webp = (chunkName: string, flags: number) =>
	bytes('RIFF', [0, 0, 0, 0], 'WEBP', chunkName, [10, 0, 0, 0], [flags, 0, 0, 0]);

function streamOf(...sizes: number[]) {
	const state = { cancelled: false };
	const chunks = sizes.map((size, index) => new Uint8Array(size).fill(index + 1));
	const stream = new ReadableStream<Uint8Array>({
		pull(controller) {
			const next = chunks.shift();
			if (next) controller.enqueue(next);
			else controller.close();
		},
		cancel() {
			state.cancelled = true;
		}
	});
	return { stream, state };
}

it('knows the supported formats by their signature', () => {
	expect(imageType(bytes(PNG))).toBe('image/png');
	expect(imageType(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
	expect(imageType(webp('VP8 ', 0))).toBe('image/webp');
});

it('rejects other formats and cut-off signatures', () => {
	for (const input of ['', 'GIF89a', '<svg xmlns="">', '\x89PNG', 'RIFF\0\0\0\0WAVE']) {
		expect(imageType(bytes(input))).toBeNull();
	}
});

it('finds animation in a PNG only before the image data', () => {
	expect(isAnimated(bytes(PNG, ...chunk('IHDR', 13), ...chunk('acTL', 8)))).toBe(true);
	expect(
		isAnimated(bytes(PNG, ...chunk('IHDR', 13), ...chunk('IDAT', 5), ...chunk('acTL', 8)))
	).toBe(false);
	expect(isAnimated(bytes(PNG, ...chunk('IHDR', 13)))).toBe(false);
	expect(isAnimated(bytes(PNG, [0xff, 0xff, 0xff, 0xff], 'junk'))).toBe(false);
});

it('reads the animation flag of an extended WebP', () => {
	expect(isAnimated(webp('VP8X', 0x02))).toBe(true);
	expect(isAnimated(webp('VP8X', 0x10))).toBe(false);
	expect(isAnimated(webp('VP8 ', 0x02))).toBe(false);
});

it('joins the chunks of a body up to the limit', async () => {
	const { stream } = streamOf(2, 3);
	expect(await readLimited(stream, 5)).toEqual(new Uint8Array([1, 1, 2, 2, 2]));
	expect(await readLimited(null, 5)).toEqual(new Uint8Array());
});

it('stops reading a body that passes the limit', async () => {
	const { stream, state } = streamOf(3, 3, 3, 3);
	expect(await readLimited(stream, 5)).toBeNull();
	expect(state.cancelled).toBe(true);
});
