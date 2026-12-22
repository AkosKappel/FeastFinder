import { describe, expect, it } from 'vitest';
import { aisleOf, ingredientKey, isStaple } from '../../app/utils/ingredients';

describe('ingredientKey', () => {
  it('matches singular and plural spellings', () => {
    for (const [one, many] of [
      ['Egg', 'eggs'],
      ['tomato', 'Tomatoes'],
      ['bay leaf', 'bay leaves'],
      ['garlic', 'Garlic Cloves'],
      ['raspberry', 'raspberries'],
    ]) {
      expect(ingredientKey(one!)).toBe(ingredientKey(many!));
    }
  });

  it('keeps different ingredients apart', () => {
    expect(ingredientKey('cloves')).not.toBe(ingredientKey('garlic clove'));
    expect(ingredientKey('rice')).not.toBe(ingredientKey('rice vinegar'));
  });
});

describe('isStaple', () => {
  it('knows salt, pepper, water and oil, but not things named after them', () => {
    expect(['Salt', 'black pepper', 'Water', 'extra virgin olive oil'].every(isStaple)).toBe(true);
    expect(['red pepper', 'salt cod', 'rose water', 'sesame seed oil'].some(isStaple)).toBe(false);
  });
});

describe('aisleOf', () => {
  it.each([
    ['Onions', 'Fruit and vegetables'],
    ['red pepper', 'Fruit and vegetables'],
    ['egg plants', 'Fruit and vegetables'],
    ['oyster mushrooms', 'Fruit and vegetables'],
    ['ground beef', 'Meat and fish'],
    ['beef stock', 'Tins, sauces and oils'],
    ['tomato puree', 'Tins, sauces and oils'],
    ['butter', 'Dairy and eggs'],
    ['peanut butter', 'Tins, sauces and oils'],
    ['breadcrumbs', 'Bread and bakery'],
    ['bread flour', 'Baking and sweets'],
    ['rice vinegar', 'Tins, sauces and oils'],
    ['rice', 'Pasta, rice and grains'],
    ['black pepper', 'Herbs and spices'],
    ['ground cumin', 'Herbs and spices'],
    ['white wine', 'Drinks'],
    ['falafel', 'Other'],
  ])('puts %s in %s', (name, aisle) => {
    expect(aisleOf(name)).toBe(aisle);
  });
});
