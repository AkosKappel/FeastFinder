// Builds public/data/meals.json: a small index of every meal (name, image, category, country and
// ingredient names). The free API cannot list meals by country reliably (many meals have no area)
// or filter by several ingredients, so those features work on this index instead.
// Also writes public/sitemap.xml with the main pages and every meal, category and cuisine, and
// public/data/saved/, copies of the API responses that the app uses when TheMealDB is down.
// Runs before `pnpm dev` (only when the file is missing) and before `pnpm generate`.
//
// When the API does not answer, everything is built from the committed copy in data/recipes.json.
// `pnpm data:save` refreshes that copy.
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { sitePaths } from './site-routes.mjs';
import { countryCodeOf } from '../app/utils/countryCode.ts';

const API = 'https://www.themealdb.com/api/json/v1/1/';
const OUTPUT = new URL('../public/data/meals.json', import.meta.url);
const SAVED = new URL('../public/data/saved/', import.meta.url);
const BACKUP = new URL('../data/recipes.json', import.meta.url);
const SITEMAP = new URL('../public/sitemap.xml', import.meta.url);
const SITE_URL = 'https://feastfinder.akoskappel.dev/';

const fetchJson = async path => {
  // Retries network errors, HTTP errors and the occasional malformed body under load.
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(API + path, { signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (attempt === 3) throw new Error(`${path}: ${error.message}`, { cause: error });
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
};

if (process.argv.includes('--if-missing')) {
  try {
    await access(OUTPUT);
    process.exit(0);
  } catch {
    // Not built yet: continue.
  }
}

const fetchRecipes = async () => {
  const meals = new Map();
  for (const letter of 'abcdefghijklmnopqrstuvwxyz0123456789') {
    const { meals: found } = await fetchJson(`search.php?f=${letter}`);
    for (const meal of found ?? []) meals.set(meal.idMeal, meal);
    // Be gentle with a free API.
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  const { categories } = await fetchJson('categories.php');
  const { meals: ingredients } = await fetchJson('list.php?i=list');
  return { meals: [...meals.values()], categories, ingredients };
};

const saving = process.argv.includes('--save');
const backup = JSON.parse(await readFile(BACKUP, 'utf8').catch(() => 'null'));
let recipes;
try {
  recipes = await fetchRecipes();
  // An API that is being shut down may still answer, but with little or nothing in it.
  const complete = recipes.categories?.length && recipes.ingredients?.length;
  if (!complete || recipes.meals.length < (backup?.meals.length ?? 1) * 0.9) {
    throw new Error(`only ${recipes.meals.length} meals or incomplete lists returned`);
  }
} catch (error) {
  if (saving || !backup) throw error;
  console.warn(`TheMealDB is not usable (${error.message}), building from the copy in data/recipes.json`);
  recipes = backup;
}

if (saving) {
  // One entry per line, in a fixed order, so changes stay readable in git.
  const lines = (entries, id) =>
    `[\n${[...entries]
      .sort((a, b) => a[id] - b[id])
      .map(entry => JSON.stringify(entry))
      .join(',\n')}\n]`;
  await mkdir(new URL('.', BACKUP), { recursive: true });
  await writeFile(
    BACKUP,
    `{"meals":${lines(recipes.meals, 'idMeal')},"categories":${lines(recipes.categories, 'idCategory')},"ingredients":${lines(recipes.ingredients, 'idIngredient')}}\n`,
  );
}

const unknownCountries = new Set();
const index = recipes.meals
  .map(meal => {
    const country = meal.strCountry?.trim() || null;
    const countryCode = country ? countryCodeOf(country) : null;
    if (country && !countryCode) unknownCountries.add(country);

    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
      // "Free-range egg, beaten" is an egg; the fridge page also separates its ingredients with commas.
      const name = meal[`strIngredient${i}`]?.split(',')[0].trim().toLowerCase();
      if (name && !ingredients.includes(name)) ingredients.push(name);
    }

    return {
      idMeal: meal.idMeal,
      strMeal: meal.strMeal.trim(),
      strMealThumb: meal.strMealThumb,
      strCategory: meal.strCategory,
      strCountry: country,
      countryCode,
      ingredients,
    };
  })
  .sort((a, b) => a.strMeal.localeCompare(b.strMeal));

await mkdir(new URL('.', OUTPUT), { recursive: true });
await writeFile(OUTPUT, JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 10), meals: index }));

await rm(SAVED, { recursive: true, force: true });
await mkdir(new URL('meals/', SAVED), { recursive: true });
await writeFile(new URL('categories.json', SAVED), JSON.stringify(recipes.categories));
await writeFile(new URL('ingredients.json', SAVED), JSON.stringify(recipes.ingredients));
for (const meal of recipes.meals) {
  await writeFile(new URL(`meals/${meal.idMeal}.json`, SAVED), JSON.stringify(meal));
}

// Trailing slashes: every page is a folder with an index.html, and GitHub Pages redirects to the slash.
const urls = sitePaths(index).map(
  path => `  <url><loc>${SITE_URL}${path ? `${path.replaceAll('&', '&amp;')}/` : ''}</loc></url>`,
);
await writeFile(
  SITEMAP,
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);

console.log(`Wrote ${index.length} meals to ${OUTPUT.pathname} and ${urls.length} URLs to ${SITEMAP.pathname}`);
if (unknownCountries.size) {
  console.warn(`No country code for: ${[...unknownCountries].join(', ')}. Add them to COUNTRY_CODE_OVERRIDES.`);
}
