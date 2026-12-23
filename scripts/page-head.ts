// The title, description and link preview of a page, written into its copy of the app shell during
// `nuxt generate`. Chat apps and social sites do not run the app, so without this every shared recipe
// would preview as the home page. Keep the titles in step with the useHead calls in app/pages.
import type { Meal } from '../app/types/Meal';
import { mealDescription } from '../app/utils/seo';

interface PageHead {
  title?: string;
  description?: string;
  image?: string;
  /** Pages that show what is saved in the visitor's browser have nothing for search engines. */
  noindex?: boolean;
}

const PAGES: Record<string, PageHead> = {
  '': {},
  meals: { title: 'Meals' },
  ingredients: { title: 'Ingredients' },
  categories: { title: 'Categories' },
  cuisines: { title: 'Cuisines' },
  fridge: { title: "What's in my fridge?" },
  about: { title: 'About' },
  random: { title: 'Random meal', noindex: true },
  favourites: { title: 'Favourites', noindex: true },
  planner: { title: 'Meal planner', noindex: true },
  'shopping-list': { title: 'Shopping list', noindex: true },
};

/** `path` has no slashes around it; undefined means the page keeps the shell's own head (404.html). */
export const pageHead = (path: string, loadMeal: (id: string) => Meal): PageHead | undefined => {
  const [section, param] = path.split('/');
  if (!param) return PAGES[path];
  const name = decodeURIComponent(param);
  if (section === 'meals') {
    const meal = loadMeal(name);
    return { title: meal.strMeal, description: mealDescription(meal), image: meal.strMealThumb };
  }
  if (section === 'categories') {
    return { title: `${name} meals`, description: `${name} recipes with ingredients and step-by-step instructions.` };
  }
  if (section === 'cuisines') {
    return {
      title: `${name} cuisine`,
      description: `Recipes from ${name}, with ingredients and step-by-step instructions.`,
    };
  }
};

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Replaces the value `pattern` finds between its two groups, and fails when the shell has changed. */
const fill = (html: string, pattern: RegExp, value: string) => {
  if (!pattern.test(html)) throw new Error(`The app shell has no ${pattern}`);
  return html.replace(pattern, (_, before: string, after: string) => before + escapeHtml(value) + after);
};

const meta = (name: string) => new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*(")`);

export const writePageHead = (html: string, url: string, { title, description, image, noindex }: PageHead) => {
  let page = html;
  if (title) {
    page = fill(page, /(<title>)[^<]*(<\/title>)/, `${title} · Feast Finder`);
    page = fill(page, meta('og:title'), title);
  }
  if (description) {
    page = fill(page, meta('description'), description);
    page = fill(page, meta('og:description'), description);
  }
  if (image) {
    // The size and the description belong to the default preview image.
    page = fill(page, meta('og:image'), image).replace(/<meta property="og:image:(?:width|height|alt)"[^>]*>/g, '');
  }
  const added = [
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    noindex ? '<meta name="robots" content="noindex">' : '',
  ].join('');
  return page.replace('</head>', `${added}</head>`);
};
