import type { Category } from '@/types/Category';
import type { Ingredient } from '@/types/Ingredient';
import type { Meal, MealPreview } from '@/types/Meal';
import { ingredientKey } from './ingredients';
import { loadMealIndex } from './mealIndex';

const API_BASE_URL = 'https://www.themealdb.com/api/json/v1/1/';

// TheMealDB sends no cache headers and its data rarely changes, so responses are kept in memory
// for the whole visit. Storing the promise also merges concurrent requests for the same URL.
const TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 30 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; response: Promise<unknown> }>();

export const clearMealDbCache = () => cache.clear();

export const fetchMealDb = <T>(path: string): Promise<T> => {
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && hit.expiresAt > now) {
    return hit.response as Promise<T>;
  }

  const response = $fetch<T>(path, { baseURL: API_BASE_URL, timeout: TIMEOUT_MS });
  cache.set(path, { expiresAt: now + CACHE_TTL_MS, response });
  // Never keep a failure: the next call (e.g. "Try again") must hit the API.
  response.catch(() => cache.delete(path));
  return response;
};

interface MealsResponse<T> {
  meals: T[] | null;
}

/**
 * The live answer, or the copy saved when the site was built (scripts/build-meal-index.mjs) when the
 * API fails or has nothing. Without a copy, a failure stays a failure, so the page can offer a retry.
 */
const liveOrSaved = async <T>(live: () => Promise<T[] | null | undefined>, saved: () => Promise<T[]>): Promise<T[]> => {
  let failure: unknown;
  try {
    const items = await live();
    // For an invalid ID the API answers with a text instead of a list.
    if (Array.isArray(items) && items.length) return items;
  } catch (error) {
    failure = error;
  }
  try {
    return await saved();
  } catch {
    if (failure) throw failure;
    return [];
  }
};

const fetchSaved = <T>(file: string) => $fetch<T>(`${useRuntimeConfig().app.baseURL}data/saved/${file}.json`);

const filterMeals = async (filter: 'c' | 'i', value: string) =>
  (await fetchMealDb<MealsResponse<MealPreview>>(`filter.php?${filter}=${encodeURIComponent(value)}`)).meals;

export const mealDb = {
  async getMeal(id: string) {
    const path = encodeURIComponent(id);
    const [meal] = await liveOrSaved(
      async () => (await fetchMealDb<MealsResponse<Meal>>(`lookup.php?i=${path}`)).meals,
      async () => [await fetchSaved<Meal>(`meals/${path}`)],
    );
    return meal ?? null;
  },

  getCategories: () =>
    liveOrSaved(
      async () => (await fetchMealDb<{ categories: Category[] | null }>('categories.php')).categories,
      () => fetchSaved<Category[]>('categories'),
    ),

  getIngredients: () =>
    liveOrSaved(
      async () => (await fetchMealDb<MealsResponse<Ingredient>>('list.php?i=list')).meals,
      () => fetchSaved<Ingredient[]>('ingredients'),
    ),

  mealsByCategory: (category: string): Promise<MealPreview[]> =>
    liveOrSaved<MealPreview>(
      () => filterMeals('c', category),
      async () => (await loadMealIndex()).filter(meal => meal.strCategory?.toLowerCase() === category.toLowerCase()),
    ),

  mealsByIngredient: (ingredient: string): Promise<MealPreview[]> =>
    liveOrSaved<MealPreview>(
      () => filterMeals('i', ingredient),
      async () =>
        (await loadMealIndex()).filter(meal =>
          meal.ingredients.some(name => ingredientKey(name) === ingredientKey(ingredient)),
        ),
    ),
};
