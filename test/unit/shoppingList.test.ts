import { describe, expect, it } from 'vitest';
import {
  addMealsToShoppingList,
  addToShoppingList,
  groupByAisle,
  shoppingListText,
  totalOf,
} from '../../app/utils/shoppingList';

const teriyaki = [
  { name: 'Soy sauce', measure: '3/4 cup' },
  { name: 'Salt', measure: '' },
];
const pasta = [
  { name: 'soy sauce', measure: '2 tbsp' },
  { name: 'Spaghetti', measure: '500g' },
];

describe('addToShoppingList', () => {
  it('merges ingredients with the same name across meals', () => {
    const list = addToShoppingList(addToShoppingList([], 'Teriyaki', teriyaki), 'Pasta', pasta);
    expect(list.map(item => item.name)).toEqual(['Soy sauce', 'Salt', 'Spaghetti']);
    expect(list[0]!.needs).toEqual([
      { meal: 'Teriyaki', measure: '3/4 cup' },
      { meal: 'Pasta', measure: '2 tbsp' },
    ]);
  });

  it('does not add a meal twice and puts bought items back on the list when needed again', () => {
    const once = addToShoppingList([], 'Teriyaki', teriyaki);
    expect(addToShoppingList(once, 'Teriyaki', teriyaki)).toEqual(once);

    const bought = once.map(item => ({ ...item, bought: true }));
    const again = addToShoppingList(bought, 'Pasta', pasta);
    expect(again.find(item => item.name === 'Soy sauce')?.bought).toBe(false);
    expect(again.find(item => item.name === 'Salt')?.bought).toBe(true);
  });

  it('does not change the list it was given', () => {
    const list = addToShoppingList([], 'Teriyaki', teriyaki);
    const snapshot = structuredClone(list);
    addToShoppingList(list, 'Pasta', pasta);
    expect(list).toEqual(snapshot);
  });
});

describe('addMealsToShoppingList', () => {
  it('merges a week of meals into the existing list', () => {
    const existing = addToShoppingList([], 'Teriyaki', teriyaki);
    const list = addMealsToShoppingList(existing, [
      { meal: 'Teriyaki', ingredients: teriyaki },
      { meal: 'Pasta', ingredients: pasta },
    ]);
    expect(list).toEqual(addToShoppingList(existing, 'Pasta', pasta));
  });
});

describe('repeated and scaled measures', () => {
  it('keeps both amounts of an ingredient a recipe lists twice', () => {
    const [butter] = addToShoppingList([], 'Pie', [
      { name: 'Butter', measure: '50g' },
      { name: 'butter', measure: '100g' },
    ]);
    expect(butter!.needs).toEqual([{ meal: 'Pie', measure: '50g + 100g' }]);
    expect(totalOf(butter!)).toBe('150 g');
  });

  it('updates the measures of a meal only when asked to', () => {
    const once = addToShoppingList([], 'Pasta', pasta).map(item => ({ ...item, bought: true }));
    const doubled = [{ name: 'Spaghetti', measure: '1000g' }];
    expect(addToShoppingList(once, 'Pasta', doubled)).toEqual(once);
    expect(addToShoppingList(once, 'Pasta', doubled, { replace: true })[1]).toEqual({
      name: 'Spaghetti',
      needs: [{ meal: 'Pasta', measure: '1000g' }],
      bought: false,
    });
  });
});

describe('groupByAisle', () => {
  it('orders items by aisle and leaves out empty aisles', () => {
    const list = addToShoppingList(addToShoppingList([], 'Teriyaki', teriyaki), 'Pasta', pasta);
    expect(groupByAisle(list).map(group => [group.aisle, group.items.map(item => item.name)])).toEqual([
      ['Pasta, rice and grains', ['Spaghetti']],
      ['Tins, sauces and oils', ['Soy sauce']],
      ['Herbs and spices', ['Salt']],
    ]);
  });
});

describe('shoppingListText', () => {
  it('lists what is still to buy with totals, by aisle', () => {
    const list = addToShoppingList(addToShoppingList([], 'Teriyaki', teriyaki), 'Pasta', pasta);
    list[2]!.bought = true;
    expect(shoppingListText(list)).toBe('Tins, sauces and oils\n- Soy sauce: ⅞ cup\n\nHerbs and spices\n- Salt');
  });
});
