import { describe, expect, it } from 'vitest';
import type { Meal } from '../../app/types/Meal';
import { pageHead, writePageHead } from '../../scripts/page-head';

const shell =
  '<head><title>Feast Finder</title><meta name="description" content="Find recipes.">' +
  '<meta property="og:title" content="Feast Finder"><meta property="og:description" content="Find recipes.">' +
  '<meta property="og:image" content="https://example.com/og.jpg"><meta property="og:image:width" content="1200"></head>';

const meal = {
  idMeal: '1',
  strMeal: 'Mac & "Cheese"',
  strArea: 'British',
  strCategory: 'Pasta',
  strMealThumb: 'https://example.com/mac.jpg',
  strIngredient1: 'Cheese',
} as Meal;
const loadMeal = () => meal;

describe('pageHead', () => {
  it('describes meals, categories and cuisines', () => {
    expect(pageHead('meals/1', loadMeal)).toMatchObject({ title: 'Mac & "Cheese"', image: meal.strMealThumb });
    expect(pageHead('categories/Side%20dish', loadMeal)?.title).toBe('Side dish meals');
    expect(pageHead('cuisines/Japan', loadMeal)?.title).toBe('Japan cuisine');
  });

  it('keeps personal pages out of search engines and leaves unknown paths alone', () => {
    expect(pageHead('planner', loadMeal)?.noindex).toBe(true);
    expect(pageHead('meals', loadMeal)?.noindex).toBeUndefined();
    expect(pageHead('404.html', loadMeal)).toBeUndefined();
  });
});

describe('writePageHead', () => {
  it('fills in an escaped title, preview and address', () => {
    const html = writePageHead(shell, 'https://example.com/meals/1/', pageHead('meals/1', loadMeal)!);
    expect(html).toContain('<title>Mac &amp; &quot;Cheese&quot; · Feast Finder</title>');
    expect(html).toContain('<meta property="og:title" content="Mac &amp; &quot;Cheese&quot;">');
    expect(html).toContain('<meta property="og:image" content="https://example.com/mac.jpg">');
    expect(html).not.toContain('og:image:width');
    expect(html).toContain('<link rel="canonical" href="https://example.com/meals/1/">');
  });

  it('fails when the shell no longer has a tag to fill in', () => {
    expect(() => writePageHead('<head></head>', 'https://example.com/', { title: 'Meals' })).toThrow('app shell');
  });
});
