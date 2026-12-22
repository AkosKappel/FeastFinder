import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearMealDbCache, fetchMealDb, mealDb } from '../../app/utils/mealdb';

const fetchMock = vi.fn();

/** API requests get `api`, requests for files of the site come from `files`. */
const answer = (api: unknown, files: Record<string, unknown> = {}) =>
  fetchMock.mockImplementation(async (path: string) => {
    if (!path.startsWith('/')) {
      if (api instanceof Error) throw api;
      return api;
    }
    if (!(path in files)) throw new Error('404');
    return files[path];
  });

beforeEach(() => {
  vi.stubGlobal('$fetch', fetchMock);
  vi.stubGlobal('useRuntimeConfig', () => ({ app: { baseURL: '/' } }));
  clearMealDbCache();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('fetchMealDb', () => {
  it('serves repeated and concurrent requests from one API call', async () => {
    fetchMock.mockResolvedValue({ categories: [] });

    await Promise.all([fetchMealDb('categories.php'), fetchMealDb('categories.php')]);
    await fetchMealDb('categories.php');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not cache failures', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ categories: [] });

    await expect(fetchMealDb('categories.php')).rejects.toThrow('offline');
    await expect(fetchMealDb('categories.php')).resolves.toEqual({ categories: [] });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('fetches again after the cache expires', async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue({ categories: [] });

    await fetchMealDb('categories.php');
    vi.advanceTimersByTime(31 * 60 * 1000);
    await fetchMealDb('categories.php');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('mealDb', () => {
  it('encodes the filter value and returns an empty list when nothing matches', async () => {
    answer({ meals: null });

    await expect(mealDb.mealsByIngredient('mac & cheese')).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith('filter.php?i=mac%20%26%20cheese', expect.anything());
  });

  it('returns null for an unknown meal', async () => {
    answer({ meals: null });

    await expect(mealDb.getMeal('0')).resolves.toBeNull();
  });

  it('returns null when the API answers with a text for an invalid ID', async () => {
    answer({ meals: 'Invalid ID' });

    await expect(mealDb.getMeal('abc')).resolves.toBeNull();
  });
});

describe('saved copy', () => {
  it('replaces an API that fails', async () => {
    answer(new Error('offline'), {
      '/data/saved/meals/52772.json': { idMeal: '52772' },
      '/data/saved/categories.json': [{ strCategory: 'Beef' }],
      '/data/meals.json': {
        meals: [
          { idMeal: '1', strCategory: 'Beef', ingredients: ['eggs'] },
          { idMeal: '2', strCategory: 'Pork', ingredients: ['rice'] },
        ],
      },
    });

    await expect(mealDb.getMeal('52772')).resolves.toEqual({ idMeal: '52772' });
    await expect(mealDb.getCategories()).resolves.toHaveLength(1);
    await expect(mealDb.mealsByCategory('Pork')).resolves.toMatchObject([{ idMeal: '2' }]);
    await expect(mealDb.mealsByIngredient('Egg')).resolves.toMatchObject([{ idMeal: '1' }]);
  });

  it('replaces an API that answers with something else, such as a parked page', async () => {
    answer('<html>For sale</html>', { '/data/saved/meals/52772.json': { idMeal: '52772' } });
    await expect(mealDb.getMeal('52772')).resolves.toEqual({ idMeal: '52772' });
  });

  it('keeps the API error when there is no copy', async () => {
    answer(new Error('offline'));
    await expect(mealDb.getMeal('52772')).rejects.toThrow('offline');
  });
});
