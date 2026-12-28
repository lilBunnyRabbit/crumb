import { env } from 'cloudflare:workers';
import type { RecipeImages } from '#lib/recipe.ts';
import { apiError } from './api.ts';
import { imageType, isAnimated, readLimited } from './image-bytes.ts';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 25_000_000;
/** The WebP format cannot store a longer side. */
const MAX_WEBP_SIDE = 16383;

/** Change the profile together with the variants, so the same photo is processed again. */
const PROFILE = 'v1';
const FULL = { width: 1536, quality: 85 };
const THUMBNAIL = { width: 480, quality: 80 };

const paths = {
	full: (id: string) => `${id}.webp`,
	thumbnail: (id: string) => `${id}/thumb.webp`
};

interface ImageRow {
	id: string;
	width: number;
	height: number;
	bytes: number;
	thumbnail_bytes: number;
}

export class ImageError extends Error {
	readonly status: number;
	readonly code: string;

	constructor(status: number, code: string, message: string) {
		super(message);
		this.status = status;
		this.code = code;
	}
}

/** 9516 is the live answer for a damaged file, 9523 the one from the local simulator. */
const UNREADABLE = new Set([9412, 9516, 9520, 9523]);
const QUOTA_USED_UP = 9422;
const TOO_MANY_PIXELS = 9413;

function tooManyPixels(): ImageError {
	return new ImageError(413, 'too_many_pixels', 'Send an image of at most 25 megapixels.');
}

/** Turns the Images errors that the uploaded file or the plan causes into API errors. */
function uploadError(error: unknown): unknown {
	const code = error instanceof Error && 'code' in error ? Number(error.code) : 0;
	if (code === TOO_MANY_PIXELS) return tooManyPixels();
	if (code === QUOTA_USED_UP) {
		return new ImageError(
			503,
			'image_quota_exceeded',
			"This month's image processing quota is used up. Uploads work again next month."
		);
	}
	if (UNREADABLE.has(code)) {
		return new ImageError(422, 'invalid_image', 'The image is damaged or cannot be processed.');
	}
	return error;
}

export function imageLinks(id: string) {
	const url = (path: string) => `${env.PUBLIC_BASE_URL}/images/${path}`;
	return { url: url(paths.full(id)), thumbnailUrl: url(paths.thumbnail(id)) };
}

/** The uploaded images with these IDs. IDs that do not exist are left out. */
export async function getImages(ids: string[]): Promise<RecipeImages> {
	if (!ids.length) return {};
	const { results } = await env.DB.prepare(
		'SELECT id, width, height FROM images WHERE id IN (SELECT value FROM json_each(?))'
	)
		.bind(JSON.stringify(ids))
		.all<Pick<ImageRow, 'id' | 'width' | 'height'>>();
	return Object.fromEntries(
		results.map(({ id, width, height }) => [id, { ...imageLinks(id), width, height }])
	);
}

function imageResource(row: ImageRow) {
	return {
		id: row.id,
		...imageLinks(row.id),
		width: row.width,
		height: row.height,
		bytes: row.bytes,
		thumbnailBytes: row.thumbnail_bytes,
		mimeType: 'image/webp'
	};
}

function streamOf(bytes: BufferSource): ReadableStream<Uint8Array> {
	return new Response(bytes).body!;
}

async function readUpload(request: Request): Promise<Uint8Array<ArrayBuffer>> {
	const bytes = await readLimited(request.body, MAX_BYTES);
	if (!bytes) throw new ImageError(413, 'image_too_large', 'Send an image of at most 10 MiB.');
	if (!bytes.byteLength) throw new ImageError(422, 'empty_image', 'The request body is empty.');

	const type = imageType(bytes);
	const declared = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
	if (!type || type !== declared) {
		throw new ImageError(
			415,
			'unsupported_image',
			'Send a PNG, JPEG or WebP image with its own Content-Type.'
		);
	}
	if (isAnimated(bytes)) {
		throw new ImageError(415, 'animated_image', 'Animated images are not supported.');
	}
	return bytes;
}

async function inspect(bytes: BufferSource): Promise<{ width: number; height: number }> {
	const info = await env.IMAGES.info(streamOf(bytes));
	if (!('width' in info)) throw new Error(`Unexpected image format ${info.format}`);
	return info;
}

async function resize(bytes: BufferSource, { width, quality }: typeof FULL): Promise<ArrayBuffer> {
	const result = await env.IMAGES.input(streamOf(bytes))
		.transform({ width, height: MAX_WEBP_SIDE, fit: 'scale-down' })
		.output({ format: 'image/webp', quality, anim: false });
	return new Response(result.image()).arrayBuffer();
}

async function store(id: string, digest: string, full: ArrayBuffer, thumbnail: ArrayBuffer) {
	const { width, height } = await inspect(full);
	const httpMetadata = { contentType: 'image/webp' };
	await env.RECIPE_IMAGES.put(paths.full(id), full, { httpMetadata });
	await env.RECIPE_IMAGES.put(paths.thumbnail(id), thumbnail, { httpMetadata });
	return env.DB.prepare(
		`INSERT INTO images (id, digest, profile, width, height, bytes, thumbnail_bytes, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING *`
	)
		.bind(
			id,
			digest,
			PROFILE,
			width,
			height,
			full.byteLength,
			thumbnail.byteLength,
			new Date().toISOString()
		)
		.first<ImageRow>();
}

async function deleteObjects(id: string): Promise<void> {
	await env.RECIPE_IMAGES.delete([paths.full(id), paths.thumbnail(id)]);
}

async function findByDigest(digest: string): Promise<ImageRow | null> {
	return env.DB.prepare('SELECT * FROM images WHERE digest = ? AND profile = ?')
		.bind(digest, PROFILE)
		.first<ImageRow>();
}

async function process(bytes: Uint8Array<ArrayBuffer>) {
	const { width, height } = await inspect(bytes);
	if (width * height > MAX_PIXELS) throw tooManyPixels();

	const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex();
	const existing = await findByDigest(digest);
	if (existing) return { existing };

	const full = await resize(bytes, FULL);
	const thumbnail = await resize(bytes, THUMBNAIL);
	return { digest, full, thumbnail };
}

export async function uploadImage(request: Request) {
	const { success } = await env.UPLOAD_LIMIT.limit({ key: 'images' });
	if (!success) {
		throw new ImageError(429, 'too_many_uploads', 'Too many uploads. Try again in a minute.');
	}

	const bytes = await readUpload(request);
	const { existing, digest, full, thumbnail } = await process(bytes).catch((error: unknown) => {
		throw uploadError(error);
	});
	if (existing) return { image: imageResource(existing), created: false };

	const id = crypto.randomUUID();
	let row: ImageRow | null;
	try {
		row = await store(id, digest, full, thumbnail);
	} catch (error) {
		// The insert can fail after it was saved, so the row goes first: no row may outlive its files.
		await env.DB.prepare('DELETE FROM images WHERE id = ?').bind(id).run();
		await deleteObjects(id);
		throw error;
	}
	if (row) return { image: imageResource(row), created: true };

	await deleteObjects(id);
	const winner = await findByDigest(digest);
	if (!winner) throw new Error('The image that won the upload is gone');
	return { image: imageResource(winner), created: false };
}

export async function serveImage(id: string, variant: keyof typeof paths): Promise<Response> {
	const row = await env.DB.prepare('SELECT id FROM images WHERE id = ?').bind(id).first();
	const object = row && (await env.RECIPE_IMAGES.get(paths[variant](id)));
	if (!object) return apiError(404, 'not_found', 'No image has this ID.');
	return new Response(object.body, {
		headers: {
			'content-type': 'image/webp',
			'content-length': String(object.size),
			etag: object.httpEtag,
			'cache-control': 'public, max-age=31536000, immutable',
			'x-content-type-options': 'nosniff'
		}
	});
}
