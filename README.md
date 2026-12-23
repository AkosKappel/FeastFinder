# Feast Finder

[![Build, test and deploy](https://github.com/AkosKappel/FeastFinder/actions/workflows/nuxtjs.yml/badge.svg)](https://github.com/AkosKappel/FeastFinder/actions/workflows/nuxtjs.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
![Nuxt 4](https://img.shields.io/badge/Nuxt-4-00DC82?logo=nuxt&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/tested_with-Vitest-6E9F18?logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/e2e-Playwright-2EAD33?logo=playwright&logoColor=white)

Feast Finder is a web application for finding recipes by meal name, ingredient, food category or cuisine. Each meal shows its ingredients, step-by-step instructions and a video when available. Recipe data comes from [TheMealDB API](https://www.themealdb.com/api.php).

**Live demo:** https://feastfinder.akoskappel.dev/

**Case study:** [akoskappel.dev/projects/feast-finder](https://akoskappel.dev/projects/feast-finder)

![Home page](./screenshots/home.webp)

## Features

- Search meals by name, with meal and ingredient suggestions while typing or by voice (Web Speech API)
- Quick find (Ctrl+K or ⌘K): jump to a page, category, cuisine or meal from anywhere with the keyboard
- Browse meals by first letter, category, ingredient (filtered by type) or cuisine (63 countries with flags), meals from your own country on the home page (from the browser language), or get a random meal
- What's in my fridge: pick the ingredients you have and get meals ranked by how much of the recipe you already have, with what is missing (salt, pepper, water and oil can count as always at home)
- Meal pages with ingredient images, numbered steps and the embedded cooking video
- Cooking mode: one step at a time in large text, fullscreen (Fullscreen API), with the screen kept on (Screen Wake Lock API), arrow keys and swipes
- Timers from the cooking times in the steps, with sound (Web Audio API), vibration and a notification (Notifications API) when done
- Read aloud (Web Speech API) with the current step highlighted, jumps to the next or previous step, or start from any step
- Cooking checklist for ingredients and steps, and a shopping list that adds up the amounts from several meals and groups them by aisle, to copy or share
- Weekly meal planner: lunch and dinner for each day, filled from the meal page, a search or your favourites, with the whole week added to the shopping list in one go, links into cooking mode, share and print
- Recipes halved, doubled or tripled, with measures as written, in metric or in US units
- Favourites saved in the browser, sharing via the Web Share API or the clipboard, print-friendly recipes
- Animated page changes where the meal photo morphs from the card into the meal page (View Transitions API, off with reduced motion)
- Light and dark theme (following the system or chosen), works offline for pages and recipes you have opened before, installable as an app
- Filters, letters and pages kept in the URL, loading skeletons, error states with retry, a 404 page
- Keyboard and screen reader friendly (Lighthouse accessibility 100, checked in CI), works on phones

| Meal page                             | On a phone, dark theme                                 |
| ------------------------------------- | ------------------------------------------------------ |
| ![Meal page](./screenshots/meal.webp) | ![Meal page on a phone](./screenshots/meal-phone.webp) |

![Cooking mode with a running timer](./screenshots/cooking-mode.webp)

![What's in my fridge](./screenshots/fridge.webp)

## Tech stack

- [Nuxt 4](https://nuxt.com/) with Vue 3 and TypeScript, rendered in the browser as a static single-page app
- [Tailwind CSS 4](https://tailwindcss.com/) with the theme defined in CSS, [Lucide](https://lucide.dev/) icons, self-hosted fonts from [Fontsource](https://fontsource.org/)
- [VueUse](https://vueuse.org/) for browser APIs (local storage, share, clipboard, wake lock, online status, speech recognition)
- [Vitest](https://vitest.dev/) unit tests, [Playwright](https://playwright.dev/) end-to-end tests with [axe](https://github.com/dequelabs/axe-core) accessibility checks, ESLint and Prettier
- GitHub Actions and GitHub Pages for CI and hosting

## How it works

- **Data:** API responses are cached in memory for 30 minutes and identical requests are merged, so browsing back and forth does not call the API again. At build time a script also collects every meal into a small index (`public/data/meals.json`, about 50 kB compressed). Browsing by letter or country, searching and the fridge run on this index, because the free API cannot filter by several ingredients and many meals have no area set.
- **When TheMealDB is down:** a full copy of the recipes, categories and ingredients is committed in `data/recipes.json`. The build uses it when the API does not answer, and every build ships the recipes with the site (`public/data/saved/`), so pages fall back to them when a live request fails. Photos still come from TheMealDB. `pnpm data:save` refreshes the committed copy.
- **Offline:** a small service worker (`public/sw.js`) keeps the app shell, built assets, recipe data and images, so pages you have visited open without a connection.
- **Hosting:** GitHub Pages serves static files only. Every meal, category and cuisine gets a prerendered copy of the app shell, so their links return 200 and can be indexed; other paths load the app from `404.html`.
- **SEO:** canonical URLs, page descriptions, `Recipe` structured data on meal pages, a sitemap built with the meal index, and link previews written into each prerendered page (`scripts/page-head.ts`).

## Getting started

Requires Node.js 22 or 24 and pnpm.

```bash
pnpm install
pnpm dev
```

| Script             | What it does                                                         |
| ------------------ | -------------------------------------------------------------------- |
| `pnpm dev`         | Start the development server on http://localhost:3000/               |
| `pnpm lint`        | Lint the code with ESLint                                            |
| `pnpm typecheck`   | Type-check the project                                               |
| `pnpm test`        | Run the unit tests                                                   |
| `pnpm test:e2e`    | Run the end-to-end tests against the generated site                  |
| `pnpm lighthouse`  | Run Lighthouse on the generated site and check the score budget      |
| `pnpm format`      | Format the code with Prettier (`format:check` only checks)           |
| `pnpm generate`    | Build the meal index, the sitemap and the static site into `.output` |
| `pnpm data:update` | Rebuild the meal index and the sitemap                               |
| `pnpm data:save`   | The same, and refresh the committed recipe copy                      |

## Testing

- **Unit tests** (`test/unit`, Vitest): helpers, the API client with mocked responses, the meal index search, the quick find options and the SEO data.
- **End-to-end tests** (`test/e2e`, Playwright): run on the generated site, served the way GitHub Pages serves it, in a desktop and a phone browser. TheMealDB is mocked, so the tests are fast and stable. They cover search, quick find, meal pages, favourites, the fridge, paging, timers (with a fake clock), read aloud (with a fake speech engine), cooking mode, units, the shopping list, the meal planner, error and 404 states, and run axe accessibility checks in the light and dark theme.
- **Lighthouse** (`lighthouserc.json`, Lighthouse CI): desktop runs on five pages of the generated site. CI fails below 100 for accessibility and SEO, 95 for best practices and 70 for performance (the home page waits for photos and data from TheMealDB, so its score varies); the reports are kept as a workflow artifact.

```bash
pnpm generate
pnpm exec playwright install chromium
pnpm test:e2e
```

## Deployment

Every push to `main`, every pull request and a weekly schedule run [the workflow](.github/workflows/nuxtjs.yml); pull requests run all checks but never deploy. The build job runs the format check, lint, type check and unit tests, then `nuxt generate` (`github_pages` preset). End-to-end tests and the Lighthouse budget then run in parallel on that same generated site, and it deploys to GitHub Pages only when both pass. The weekly run refreshes the meal index and the recipes shipped with the site; the committed copy changes only with `pnpm data:save`.

## Credits

Recipe data and images: [TheMealDB](https://www.themealdb.com/), using its free test API key for educational use.

## License

[MIT](LICENSE) © Ákos Kappel
