import type { MealIngredient } from './helpers';
import { AISLES, aisleOf, ingredientKey } from './ingredients';
import { MEASURE_JOINER, sumMeasures, type UnitSystem } from './units';

export interface ShoppingItem {
  name: string;
  /** One entry per meal that needs the ingredient; measures are free text, see `totalOf` for the sum. */
  needs: { meal: string; measure: string }[];
  bought: boolean;
}

// Recipes may list an ingredient twice, e.g. butter for the dough and for the sauce.
const mergeRepeated = (ingredients: MealIngredient[]) => {
  const merged = new Map<string, MealIngredient>();
  for (const { name, measure } of ingredients) {
    const key = ingredientKey(name);
    const first = merged.get(key);
    const measures = [first?.measure, measure].filter(Boolean).join(MEASURE_JOINER);
    merged.set(key, { name: first?.name ?? name, measure: measures });
  }
  return merged;
};

/**
 * Adds a meal's ingredients, merging items with the same name. Adding the same meal twice changes
 * nothing, unless `replace` is set: then its measures are updated, e.g. after scaling the recipe.
 */
export const addToShoppingList = (
  list: ShoppingItem[],
  meal: string,
  ingredients: MealIngredient[],
  { replace = false } = {},
) => {
  const items = list.map(item => ({ ...item, needs: [...item.needs] }));
  for (const [key, { name, measure }] of mergeRepeated(ingredients)) {
    const existing = items.find(item => ingredientKey(item.name) === key);
    if (!existing) {
      items.push({ name, needs: [{ meal, measure }], bought: false });
      continue;
    }
    const index = existing.needs.findIndex(need => need.meal === meal);
    if (index === -1) existing.needs.push({ meal, measure });
    else if (replace && existing.needs[index]!.measure !== measure) existing.needs[index] = { meal, measure };
    else continue;
    existing.bought = false;
  }
  return items;
};

/** Adds several meals at once, e.g. a week from the meal planner. */
export const addMealsToShoppingList = (
  list: ShoppingItem[],
  meals: { meal: string; ingredients: MealIngredient[] }[],
) => meals.reduce((items, { meal, ingredients }) => addToShoppingList(items, meal, ingredients), list);

/** How much to buy for all meals together; amounts that cannot be added are joined with a plus. */
export const totalOf = (item: ShoppingItem, system: UnitSystem = 'original') =>
  sumMeasures(
    item.needs.map(need => need.measure),
    system,
  ).join(MEASURE_JOINER);

/** The list in the order of a walk through the shop, aisles without items left out. */
export const groupByAisle = (list: ShoppingItem[]) =>
  AISLES.map(aisle => ({ aisle, items: list.filter(item => aisleOf(item.name) === aisle) })).filter(
    group => group.items.length,
  );

/** Plain text for copying or sharing: what is still to buy, by aisle. */
export const shoppingListText = (list: ShoppingItem[], system: UnitSystem = 'original') =>
  groupByAisle(list.filter(item => !item.bought))
    .map(({ aisle, items }) =>
      [
        aisle,
        ...items.map(item => {
          const total = totalOf(item, system);
          return total ? `- ${item.name}: ${total}` : `- ${item.name}`;
        }),
      ].join('\n'),
    )
    .join('\n\n');
