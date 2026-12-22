import type { MealPreview } from '@/types/Meal';
import { ingredientKey, isStaple } from './ingredients';

export interface MealIndexEntry extends MealPreview {
  strCountry: string | null;
  countryCode: string | null;
  ingredients: string[];
}

export interface Cuisine {
  country: string;
  countryCode: string | null;
  mealCount: number;
}

let index: Promise<MealIndexEntry[]> | null = null;

// Built by scripts/build-meal-index.mjs and shipped with the site; loaded once per visit.
export const loadMealIndex = () => {
  index ??= $fetch<{ meals: MealIndexEntry[] }>(`${useRuntimeConfig().app.baseURL}data/meals.json`)
    .then(data => data.meals)
    .catch(error => {
      index = null;
      throw error;
    });
  return index;
};

export const cuisinesOf = (meals: MealIndexEntry[]): Cuisine[] => {
  const cuisines = new Map<string, Cuisine>();
  for (const { strCountry, countryCode } of meals) {
    if (!strCountry) continue;
    const cuisine = cuisines.get(strCountry) ?? { country: strCountry, countryCode, mealCount: 0 };
    cuisine.mealCount++;
    cuisines.set(strCountry, cuisine);
  }
  return [...cuisines.values()].sort((a, b) => a.country.localeCompare(b.country));
};

export const searchMealIndex = (meals: MealIndexEntry[], { query = '', letter = '' } = {}) => {
  const term = query.trim().toLowerCase();
  return meals.filter(meal => {
    const name = meal.strMeal.toLowerCase();
    return (!letter || name.startsWith(letter)) && (!term || name.includes(term));
  });
};

export interface FridgeMatch {
  meal: MealIndexEntry;
  /** Ingredients of the meal that are at home, staples included. */
  have: number;
  /** What still has to be bought. */
  missing: string[];
}

/**
 * Meals that use at least one of the ingredients at home, those with the largest share of their own
 * ingredients at home first. With `staples`, salt, pepper, water and oil count as always at home.
 */
export const matchIngredients = (meals: MealIndexEntry[], atHome: string[], { staples = true } = {}) => {
  const home = new Set(atHome.map(ingredientKey));
  const matches: FridgeMatch[] = [];

  for (const meal of meals) {
    if (!meal.ingredients.some(name => home.has(ingredientKey(name)))) continue;
    const missing = meal.ingredients.filter(name => !home.has(ingredientKey(name)) && !(staples && isStaple(name)));
    matches.push({ meal, have: meal.ingredients.length - missing.length, missing });
  }

  const share = (match: FridgeMatch) => match.have / match.meal.ingredients.length;
  return matches.sort((a, b) => share(b) - share(a) || a.missing.length - b.missing.length);
};

export const ingredientNamesOf = (meals: MealIndexEntry[]) =>
  [...new Set(meals.flatMap(meal => meal.ingredients))].sort((a, b) => a.localeCompare(b));

export const flagUrl = (countryCode: string) =>
  `https://www.themealdb.com/images/icons/flags/big/64/${countryCode}.png`;

// "egg" and "eggs" count as one, under the spelling seen first.
export const popularIngredients = (meals: MealIndexEntry[], count: number) => {
  const uses = new Map<string, { name: string; count: number }>();
  for (const name of meals.flatMap(meal => meal.ingredients)) {
    const key = ingredientKey(name);
    const entry = uses.get(key);
    if (entry) entry.count++;
    else uses.set(key, { name, count: 1 });
  }
  return [...uses.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, count)
    .map(({ name }) => name);
};

// Items whose name starts with the query come first, then items that contain it anywhere.
export const rankMatches = <T>(items: readonly T[], query: string, nameOf: (item: T) => string, max: number) => {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  const found = items.filter(item => nameOf(item).toLowerCase().includes(term));
  const starts = (item: T) => nameOf(item).toLowerCase().startsWith(term);
  return [...found.filter(starts), ...found.filter(item => !starts(item))].slice(0, max);
};

// Meals from the country of a browser locale, e.g. "sk-SK" (or plain "sk") gives Slovak meals.
// Languages without a region fall back to the likeliest one ("en" means the United States).
export const mealsFromLocale = (meals: MealIndexEntry[], locale: string) => {
  let region: string | undefined;
  try {
    region = new Intl.Locale(locale).maximize().region?.toLowerCase();
  } catch {
    return [];
  }
  return region ? meals.filter(meal => meal.countryCode === region) : [];
};
