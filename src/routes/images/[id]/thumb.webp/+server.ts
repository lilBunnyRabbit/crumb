import { serveImage } from '#lib/server/images.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) => serveImage(params.id, 'thumbnail');
