import { describe, expect, it } from 'vitest';
import { convertMeasure, scaleMeasure, sumMeasures } from '../../app/utils/units';

describe('convertMeasure', () => {
  it('keeps the measure as written by default', () => {
    expect(convertMeasure('3/4 cup', 'original')).toBe('3/4 cup');
  });

  it('converts US measures to metric', () => {
    expect(convertMeasure('3/4 cup', 'metric')).toBe('180 ml');
    expect(convertMeasure('1 1/2 cups', 'metric')).toBe('360 ml');
    expect(convertMeasure('2 lbs', 'metric')).toBe('905 g');
    expect(convertMeasure('12 oz', 'metric')).toBe('340 g');
    expect(convertMeasure('½ cup chopped', 'metric')).toBe('120 ml chopped');
    expect(convertMeasure('5 cups', 'metric')).toBe('1.2 l');
  });

  it('converts metric measures to US', () => {
    expect(convertMeasure('500g', 'us')).toBe('1 lb');
    expect(convertMeasure('200 g', 'us')).toBe('7 oz');
    expect(convertMeasure('350g', 'us')).toBe('12 oz');
    expect(convertMeasure('70g', 'us')).toBe('2 ½ oz');
    expect(convertMeasure('250ml', 'us')).toBe('1 cup');
    expect(convertMeasure('400 ml', 'us')).toBe('1 ⅔ cups');
    expect(convertMeasure('30ml', 'us')).toBe('2 tbsp');
    expect(convertMeasure('5 ml', 'us')).toBe('1 tsp');
    expect(convertMeasure('1 kg', 'us')).toBe('2 ¼ lb');
    expect(convertMeasure('1.5 l', 'us')).toBe('6 ¼ cups');
  });

  it('leaves measures alone that are already in the system or not understood', () => {
    expect(convertMeasure('2 tbsp', 'us')).toBe('2 tbsp');
    expect(convertMeasure('100g', 'metric')).toBe('100g');
    expect(convertMeasure('2 cloves', 'metric')).toBe('2 cloves');
    expect(convertMeasure('Pinch', 'metric')).toBe('Pinch');
    expect(convertMeasure('4 Tablespoons', 'metric')).toBe('4 Tablespoons');
    expect(convertMeasure('1/2 teaspoon', 'metric')).toBe('1/2 teaspoon');
    expect(convertMeasure('1 (12 oz.)', 'metric')).toBe('1 (12 oz.)');
    expect(convertMeasure('175g/6oz', 'us')).toBe('175g/6oz');
    expect(convertMeasure('2 large', 'us')).toBe('2 large');
  });
});

describe('scaleMeasure', () => {
  it.each([
    ['1 cup', 2, '2 cups'],
    ['3 cups', 0.5, '1 ½ cups'],
    ['2 tbsp', 0.5, '1 tbsp'],
    ['1/3 cup', 0.5, '⅙ cup'],
    ['1-½ cups', 2, '3 cups'],
    ['75g', 0.5, '37.5g'],
    ['1.5 kg', 3, '4.5 kg'],
    ['2 cloves minced', 0.5, '1 clove minced'],
    ['1 bunch chopped', 2, '2 bunches chopped'],
    ['2 handfuls', 0.5, '1 handful'],
    ['2-3 tbsp', 2, '4-6 tbsp'],
    ['175g/6oz', 2, '350g/12oz'],
    ['2 x 400g tins', 2, '4 x 400g tins'],
  ])('%s times %d is %s', (measure, factor, expected) => {
    expect(scaleMeasure(measure, factor)).toBe(expected);
  });

  it('says so when a measure cannot be multiplied safely', () => {
    expect(scaleMeasure('Juice of 1', 2)).toBe('Juice of 1 × 2');
    expect(scaleMeasure('1 – 14-ounce can', 2)).toBe('1 – 14-ounce can × 2');
    expect(scaleMeasure('3 rashers (100g)', 0.5)).toBe('3 rashers (100g) × ½');
  });

  it('keeps measures without a number and the original amount', () => {
    expect(scaleMeasure('Pinch', 3)).toBe('Pinch');
    expect(scaleMeasure('1 1/2 cups', 1)).toBe('1 1/2 cups');
  });
});

describe('sumMeasures', () => {
  it('adds weights, volumes and counts', () => {
    expect(sumMeasures(['200g', '1 lb'])).toEqual(['655 g']);
    expect(sumMeasures(['3/4 cup', '2 tbsp'])).toEqual(['⅞ cup']);
    expect(sumMeasures(['1/4 cup', '1 tbsp'])).toEqual(['5 tbsp']);
    expect(sumMeasures(['3/4 cup', '2 tbsp'], 'metric')).toEqual(['210 ml']);
    expect(sumMeasures(['2 tbsp', '1 tbsp'], 'metric')).toEqual(['3 tbsp']);
    expect(sumMeasures(['2 cloves', '1 clove chopped'])).toEqual(['3 cloves']);
    expect(sumMeasures(['1 bunch', '2 bunches'])).toEqual(['3 bunches']);
    expect(sumMeasures(['1 tblsp', '1 tbs'])).toEqual(['2 tbsp']);
    expect(sumMeasures(['175g/6oz', '25g'])).toEqual(['200 g']);
  });

  it('keeps apart what cannot be added', () => {
    expect(sumMeasures(['1 cup', '200g'])).toEqual(['1 cup', '200 g']);
    expect(sumMeasures(['Pinch', 'Pinch', '1 tsp'])).toEqual(['Pinch', '1 tsp']);
    expect(sumMeasures(['Juice of 1', 'Juice of 1'])).toEqual(['Juice of 1', 'Juice of 1']);
    expect(sumMeasures(['1 lb 8 oz', '1 lb'])).toEqual(['1 lb 8 oz', '1 lb']);
  });
});
