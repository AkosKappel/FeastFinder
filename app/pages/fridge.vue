<template>
  <div class="container mx-auto px-4">
    <section class="my-8" :aria-busy="pending">
      <h1 class="text-4xl font-bold">What's in my fridge?</h1>
      <p class="mt-2 max-w-2xl text-lg text-gray-700">
        Add what you have at home. Meals are sorted by how much of the recipe you already have, with what is still
        missing.
      </p>

      <ErrorMessage v-if="error" @retry="refresh()" />
      <template v-else>
        <div class="mt-6">
          <IngredientPicker
            :options="ingredientNames"
            :exclude="selected"
            :types="ingredientTypes"
            @select="add"
            @unknown="name => (unknown = name)"
          />
          <p v-if="unknown" class="mt-2 text-red-700" role="alert">
            No recipe uses "{{ unknown }}". Try another spelling or pick a suggestion.
          </p>
        </div>

        <div v-if="selected.length" class="mt-5 flex flex-wrap items-center gap-2">
          <h2 class="sr-only">Your ingredients</h2>
          <button
            v-for="name in selected"
            :key="name"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full bg-bay-900 py-1.5 pl-4 pr-2.5 font-medium capitalize text-white hover:bg-bay-800"
            :aria-label="`Remove ${name}`"
            @click="remove(name)"
          >
            {{ name }}
            <X class="h-4 w-4 text-bay-200" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="px-2 py-1.5 font-medium text-gray-700 underline hover:text-ink"
            @click="selected = []"
          >
            Clear all
          </button>
        </div>

        <div v-if="suggestions.length" class="mt-5">
          <h2 class="mb-2 font-sans text-base font-semibold text-gray-700">Common ingredients</h2>
          <ul class="flex flex-wrap gap-2">
            <li v-for="name in suggestions" :key="name">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-full bg-surface py-1.5 pl-2.5 pr-4 font-medium capitalize text-ink shadow-xs ring-1 ring-line hover:bg-tint-soft"
                @click="add(name)"
              >
                <Plus class="h-4 w-4 text-accent" aria-hidden="true" />
                {{ name }}
              </button>
            </li>
          </ul>
        </div>

        <CardGridSkeleton v-if="pending" :count="4" class="mt-10" />
        <template v-else-if="selected.length">
          <label class="mt-6 inline-flex cursor-pointer items-center gap-2 text-gray-700">
            <input v-model="staples" type="checkbox" class="h-5 w-5 accent-orange-700" />
            I have salt, pepper, water and oil
          </label>
          <div class="mb-4 mt-6">
            <h2 class="text-2xl font-semibold" aria-live="polite">{{ countLabel(matches.length, 'matching meal') }}</h2>
            <p class="text-gray-600">Meals you have the most ingredients for come first.</p>
          </div>
          <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            <MealCard v-for="{ meal, have, missing } in pageOfMatches" :key="meal.idMeal" :meal="meal">
              <p class="mt-2 text-sm font-semibold text-accent">
                {{ missing.length ? `You have ${have} of ${meal.ingredients.length}` : 'You have everything' }}
              </p>
              <p v-if="missing.length" class="text-sm text-gray-600">Missing: {{ describeMissing(missing) }}</p>
            </MealCard>
          </div>
          <Pagination v-model="page" :total-pages="totalPages" label="Meal pages" />
        </template>
        <EmptyState
          v-else
          :icon="Refrigerator"
          message="Your matches show up here. Start with something you have plenty of, like rice or eggs."
          class="mt-10"
        />
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { Plus, Refrigerator, X } from '@lucide/vue';

useHead({ title: "What's in my fridge?" });
// Result cards sit under the h2 result headings.
provideCardHeading('h3');

const { data: meals, pending, error, refresh } = useMealIndex();
const ingredientNames = computed(() => ingredientNamesOf(meals.value ?? []));

// Types are a nice extra: the picker works without them if the list fails to load.
const { data: ingredientList } = useAsyncData('ingredients', () => mealDb.getIngredients());
const ingredientTypes = computed(() =>
  Object.fromEntries(
    (ingredientList.value ?? []).flatMap(({ strIngredient, strType }) =>
      strType ? [[strIngredient.toLowerCase(), strType]] : [],
    ),
  ),
);

// Kept in the URL (?with=chicken,garlic) so a fridge can be bookmarked or shared.
const withParam = useQueryParam('with', { resets: ['page'] });
const selected = computed({
  get: () => withParam.value.split(',').filter(Boolean),
  set: names => (withParam.value = names.join(',')),
});

// Counted once per load; picking an ingredient only filters this short list.
const popular = computed(() => popularIngredients(meals.value ?? [], 30));
const suggestions = computed(() => {
  const chosen = new Set(selected.value.map(ingredientKey));
  return popular.value
    .filter(name => !chosen.has(ingredientKey(name)) && !(staples.value && isStaple(name)))
    .slice(0, 10);
});

const unknown = ref('');

const add = (name: string) => {
  unknown.value = '';
  if (!selected.value.includes(name)) selected.value = [...selected.value, name];
};

const remove = (name: string) => (selected.value = selected.value.filter(selectedName => selectedName !== name));

// On by default, so only switching it off shows in the URL.
const staplesParam = useQueryParam('staples', { resets: ['page'] });
const staples = computed({
  get: () => staplesParam.value !== 'no',
  set: on => (staplesParam.value = on ? '' : 'no'),
});

const matches = computed(() => matchIngredients(meals.value ?? [], selected.value, { staples: staples.value }));

const PAGE_SIZE = 24;
const MISSING_SHOWN = 4;
const pageParam = usePageParam();
const totalPages = computed(() => Math.max(1, Math.ceil(matches.value.length / PAGE_SIZE)));
const page = computed({
  get: () => Math.min(pageParam.value, totalPages.value),
  set: value => (pageParam.value = value),
});
const pageOfMatches = computed(() => matches.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));

const describeMissing = (missing: string[]) => {
  const shown = missing.slice(0, MISSING_SHOWN).join(', ');
  return missing.length > MISSING_SHOWN ? `${shown} and ${missing.length - MISSING_SHOWN} more` : shown;
};
</script>
