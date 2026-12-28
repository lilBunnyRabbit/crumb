import { json } from '@sveltejs/kit';
import { apiError, requireWriteToken } from '#lib/server/api.ts';
import { ImageError, uploadImage } from '#lib/server/images.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	const denied = await requireWriteToken(request);
	if (denied) return denied;

	try {
		const { image, created } = await uploadImage(request);
		return json(image, {
			status: created ? 201 : 200,
			headers: { 'cache-control': 'no-store' }
		});
	} catch (error) {
		if (error instanceof ImageError) return apiError(error.status, error.code, error.message);
		console.error(error);
		return apiError(503, 'image_service_unavailable', 'The image was not saved. Try again later.');
	}
};
