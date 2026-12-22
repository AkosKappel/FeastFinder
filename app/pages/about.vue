<template>
  <div>
    <header class="surface-dark bg-bay-900 text-white">
      <div class="container mx-auto max-w-5xl px-4 py-12 text-center md:py-16">
        <h1 class="text-4xl font-bold md:text-5xl">About Feast Finder</h1>
        <p class="mx-auto mt-4 max-w-2xl text-lg text-bay-100">
          A recipe finder for the question "what should I cook today?". Search by meal name, browse by ingredient,
          category or cuisine, and follow the recipe step by step.
        </p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <nuxt-link
            to="/meals"
            class="inline-flex items-center gap-2 rounded-xl bg-orange-700 px-5 py-3 font-semibold text-white hover:bg-orange-600 focus-visible:ring-offset-bay-900"
          >
            <UtensilsCrossed class="h-5 w-5" aria-hidden="true" />
            Browse meals
          </nuxt-link>
          <a
            href="https://github.com/AkosKappel/FeastFinder"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 rounded-xl bg-bay-800 px-5 py-3 font-semibold text-bay-50 hover:bg-bay-700 focus-visible:ring-offset-bay-900"
          >
            <Code class="h-5 w-5 text-saffron" aria-hidden="true" />
            Source code
          </a>
        </div>
      </div>
    </header>

    <div class="container mx-auto max-w-5xl px-4 py-4">
      <section class="mt-14" aria-labelledby="features-heading">
        <h2 id="features-heading" class="mb-6 text-2xl font-semibold">What it does</h2>
        <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <li
            v-for="feature in features"
            :key="feature.title"
            class="rounded-2xl bg-surface p-5 shadow-xs ring-1 ring-line"
          >
            <span class="inline-flex rounded-xl bg-orange-50 p-2.5">
              <component :is="feature.icon" class="h-6 w-6 text-accent" aria-hidden="true" />
            </span>
            <h3 class="mt-3 text-lg font-semibold">{{ feature.title }}</h3>
            <p class="mt-1 text-gray-700">{{ feature.text }}</p>
          </li>
        </ul>
      </section>

      <section class="mt-14 grid gap-8 md:grid-cols-2" aria-labelledby="how-heading">
        <div>
          <h2 id="how-heading" class="mb-4 text-2xl font-semibold">How it works</h2>
          <ul class="space-y-3 text-gray-700">
            <li v-for="point in howItWorks" :key="point" class="flex gap-3">
              <Check class="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <span>{{ point }}</span>
            </li>
          </ul>
        </div>
        <div>
          <h2 class="mb-4 text-2xl font-semibold">Built with</h2>
          <ul class="flex flex-wrap gap-2">
            <li v-for="tool in stack" :key="tool.name">
              <a
                :href="tool.href"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-block rounded-full bg-surface px-4 py-2 font-medium text-gray-800 shadow-xs ring-1 ring-line hover:text-accent"
              >
                {{ tool.name }}
              </a>
            </li>
          </ul>
        </div>
      </section>

      <section
        class="mt-14 rounded-2xl bg-surface p-6 shadow-xs ring-1 ring-line md:p-8"
        aria-labelledby="author-heading"
      >
        <h2 id="author-heading" class="text-2xl font-semibold">Who made it</h2>
        <p class="mt-3 text-gray-700">
          Feast Finder is a portfolio project by Ákos Kappel. It started in January 2024 and was rebuilt in 2026 on Nuxt
          4 with tests, accessibility improvements and a new design.
        </p>
        <div class="mt-5 flex flex-wrap gap-3">
          <a
            v-for="link in authorLinks"
            :key="link.label"
            :href="link.href"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 rounded-xl bg-tint-soft px-4 py-2.5 font-medium text-gray-800 ring-1 ring-line hover:bg-orange-50"
          >
            <ExternalLink class="h-4 w-4" aria-hidden="true" />
            {{ link.label }}
          </a>
        </div>
      </section>

      <section class="mt-14" aria-labelledby="data-heading">
        <h2 id="data-heading" class="mb-3 text-2xl font-semibold">Data and limits</h2>
        <p class="text-gray-700">
          All recipes, photos and ingredient images come from
          <a
            href="https://www.themealdb.com/"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-accent underline"
            >TheMealDB</a
          >, a free, community-built recipe database. Feast Finder uses its public test key, which is meant for
          development and education. Recipes are in English, measures are as written by the contributors, and some meals
          have no video or source link.
        </p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  CalendarDays,
  Check,
  ChefHat,
  Code,
  ExternalLink,
  Heart,
  Refrigerator,
  Scale,
  Search,
  ShoppingBasket,
  Smartphone,
  TextSearch,
  Timer,
  UtensilsCrossed,
  Volume2,
} from '@lucide/vue';

useHead({ title: 'About' });

const features = [
  {
    icon: Search,
    title: 'Search and browse',
    text: 'Search by typing or by voice with suggestions as you go. Browse by first letter, ingredient, category or cuisine, see meals from your country on the home page, or let Surprise me pick one.',
  },
  {
    icon: TextSearch,
    title: 'Quick find',
    text: 'Press Ctrl+K (⌘K on a Mac) on any page to jump to a page, category, cuisine or meal with the keyboard.',
  },
  {
    icon: Refrigerator,
    title: "What's in my fridge?",
    text: 'Pick the ingredients you have and see which meals you are closest to cooking, with what is still missing.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Step-by-step recipes',
    text: 'Ingredients with pictures and measures, numbered steps, a checklist to tick off while cooking, and the video when there is one.',
  },
  {
    icon: ChefHat,
    title: 'Cooking mode',
    text: 'One step at a time in large text, full screen, with the screen kept on. Swipe or use the arrow keys.',
  },
  {
    icon: Timer,
    title: 'Timers',
    text: 'Cooking times in the steps become timers that ring, vibrate and notify you, even on another page.',
  },
  {
    icon: Volume2,
    title: 'Read aloud',
    text: 'Hands full? The browser reads the steps, and you can jump to the next or previous one.',
  },
  {
    icon: CalendarDays,
    title: 'Meal planner',
    text: 'Plan lunch and dinner for the week from a recipe, a search or your favourites. Move meals around, start cooking from the plan, share or print it.',
  },
  {
    icon: ShoppingBasket,
    title: 'Shopping list',
    text: 'Add what you still need from a recipe or the whole week at once. Amounts are added up and sorted by aisle, and you can tick items off, copy or share the list.',
  },
  {
    icon: Scale,
    title: 'Amounts and units',
    text: 'Halve, double or triple a recipe, and show measures as written, in grams and millilitres, or in cups and ounces.',
  },
  {
    icon: Heart,
    title: 'Favourites and sharing',
    text: 'Save meals with one tap, share a recipe from your phone or print a clean copy.',
  },
  {
    icon: Smartphone,
    title: 'Works everywhere',
    text: 'Install it as an app, open pages you have seen before offline, switch between light and dark, and use it with a keyboard or screen reader.',
  },
];

const howItWorks = [
  'A static single-page app built with Nuxt and hosted on GitHub Pages.',
  'Recipe data is loaded in your browser from TheMealDB and cached for 30 minutes, so browsing back and forth is instant. If TheMealDB does not answer, the site uses its own saved copy of the recipes.',
  'No accounts and no tracking. Favourites, the meal plan, the shopping list, units and theme are stored only in this browser, so clearing its site data removes them.',
  'Every change is linted, type-checked, tested in a real browser and deployed automatically by GitHub Actions.',
];

const stack = [
  { name: 'Nuxt 4', href: 'https://nuxt.com/' },
  { name: 'Vue 3', href: 'https://vuejs.org/' },
  { name: 'TypeScript', href: 'https://www.typescriptlang.org/' },
  { name: 'Tailwind CSS 4', href: 'https://tailwindcss.com/' },
  { name: 'VueUse', href: 'https://vueuse.org/' },
  { name: 'Lucide icons', href: 'https://lucide.dev/' },
  { name: 'Vitest', href: 'https://vitest.dev/' },
  { name: 'Playwright', href: 'https://playwright.dev/' },
  { name: 'GitHub Pages', href: 'https://pages.github.com/' },
];

const authorLinks = [
  { label: 'GitHub', href: 'https://github.com/AkosKappel' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/%C3%A1kos-kappel-b53344220' },
];
</script>
