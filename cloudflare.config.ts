import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'crumb',
		compatibilityDate: '2026-12-01',
		env: {
			DB: bindings.d1({ id: 'aa0205c5-927e-4601-8d8e-0af06403a585', name: 'crumb' }),
			RECIPE_WRITE_TOKEN: bindings.secret()
		}
	}
});
