export const MAX_SERVINGS = 999;

export const RecipeLayout = { PAGE: 'page', CHART: 'chart', COOK: 'cook' } as const;
export type RecipeLayout = (typeof RecipeLayout)[keyof typeof RecipeLayout];

export function readLayout(params: Pick<URLSearchParams, 'get'>): RecipeLayout {
	const view = params.get('view');
	return Object.values(RecipeLayout).find((layout) => layout === view) ?? RecipeLayout.PAGE;
}
