<template>
  <div class="container mx-auto px-4">
    <section class="my-8" :aria-busy="pending">
      <h1 class="mb-4 text-3xl font-semibold">{{ title }}</h1>
      <LetterFilter v-model="letter" label="Meals starting with" :available="availableLetters" class="mb-6" />
      <ErrorMessage v-if="error" @retry="refresh()" />
      <CardGridSkeleton v-else-if="pending || !meals" />
      <template v-else>
        <p class="mb-4 text-gray-600" aria-live="polite">{{ countLabel(results.length, 'meal') }}</p>
        <MealGrid :meals="pageItems" empty-message="No meals match. Try another name or letter." />
        <Pagination v-model="page" :total-pages="totalPages" label="Meal pages" />
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
const PAGE_SIZE = 24;

// Searching and browsing run on the meal index, so every keystroke and letter is instant.
const query = useQueryParam('q', { resets: ['page'] });
const letter = useQueryParam('letter', { resets: ['page'] });

const title = computed(() => (query.value ? `Results for “${query.value}”` : 'Meals'));
useHead({ title });

const { data: meals, pending, error, refresh } = useMealIndex();

const availableLetters = computed(() => (meals.value ? firstLetters(meals.value.map(meal => meal.strMeal)) : null));
const results = computed(() => searchMealIndex(meals.value ?? [], { query: query.value, letter: letter.value }));
const { page, totalPages, pageItems } = usePagination(results, PAGE_SIZE);
</script>
