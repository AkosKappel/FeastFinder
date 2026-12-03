import type { MealIndexEntry } from '@/utils/mealIndex';

// Pages that need the meal index to render share one async data entry, so it loads once per visit.
export const useMealIndex = () => useAsyncData('meal-index', () => loadMealIndex());

// Components that only need it after the visitor acts (focus, open) load it on demand.
export const useLazyMealIndex = () => {
  const meals = shallowRef<MealIndexEntry[]>([]);
  const load = () => {
    if (!meals.value.length)
      loadMealIndex().then(
        index => (meals.value = index),
        () => {},
      );
  };
  return { meals, load };
};
