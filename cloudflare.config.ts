import { bindings, defineConfig } from 'cf/config';

export default defineConfig(({ mode }) => ({
	worker: {
		name: 'crumb',
		compatibilityDate: '2026-12-01',
		env: {
			DB: bindings.d1({ id: 'aa0205c5-927e-4601-8d8e-0af06403a585', name: 'crumb' }),
			RECIPE_IMAGES: bindings.r2({ name: 'crumb-images' }),
			IMAGES: bindings.images(),
			UPLOAD_LIMIT: bindings.rateLimit({ namespace: '1001', simple: { limit: 20, period: 60 } }),
			PUBLIC_BASE_URL: bindings.text(
				mode === 'development'
					? 'http://localhost:5173'
					: 'https://crumb.lilbunnyrabbit.workers.dev'
			),
			LOGIN_LIMIT: bindings.rateLimit({ namespace: '1002', simple: { limit: 10, period: 60 } }),
			RECIPE_WRITE_TOKEN: bindings.secret(),
			OWNER_PASSWORD: bindings.secret(),
			NOTES_READ_TOKEN: bindings.secret()
		}
	}
}));
