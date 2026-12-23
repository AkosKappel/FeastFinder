import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mockApi } from './mocks';

const expectNoSeriousA11yIssues = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter(violation => ['serious', 'critical'].includes(violation.impact ?? ''));
  expect(serious.map(violation => `${violation.id}: ${violation.help}`)).toEqual([]);
};

const openMenuIfCollapsed = async (page: Page) => {
  const menuButton = page.getByRole('button', { name: 'Menu' });
  if (await menuButton.isVisible()) await menuButton.click();
};

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test('home page shows recommended meals, categories and ingredients', async ({ page }) => {
  await page.goto('./');

  await expect(page.getByRole('heading', { name: 'Recommended meals' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Teriyaki Chicken Casserole' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Food categories' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Garlic', exact: true })).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});

test.describe('with an Italian browser', () => {
  test.use({ locale: 'it-IT' });

  test('the home page suggests Italian meals', async ({ page }) => {
    await page.goto('./');

    const section = page.locator('section', { has: page.getByRole('heading', { name: 'Italy cuisine' }) });
    await expect(section.getByRole('link', { name: 'Garlic Pasta' })).toBeVisible();
    await expect(section.getByRole('link', { name: 'Green Curry' })).toBeHidden();
  });
});

test('search goes to the results and keeps the query in the URL', async ({ page }) => {
  await page.goto('./');

  await page.getByRole('combobox', { name: 'Search meals' }).fill('garlic');
  await page.getByRole('combobox', { name: 'Search meals' }).press('Enter');

  await expect(page).toHaveURL(/\/meals\?q=garlic$/);
  await expect(page.getByRole('heading', { name: 'Results for “garlic”', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Garlic Pasta' })).toBeVisible();
  await expect(page.getByText('1 meal', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Clear search' }).click();
  await page.getByRole('combobox', { name: 'Search meals' }).press('Enter');
  await expect(page).toHaveURL(/\/meals$/);
  await expect(page.getByText('3 meals', { exact: true })).toBeVisible();
});

test('search suggests meals and ingredients while typing', async ({ page }) => {
  await page.goto('./');
  const search = page.getByRole('combobox', { name: 'Search meals' });

  await search.fill('gar');
  await expect(page.getByRole('option', { name: /Garlic Pasta/ })).toBeVisible();
  await expect(page.getByRole('option', { name: /garlic Ingredient/ })).toBeVisible();

  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/meals\/52000$/);
  await expect(page.getByRole('heading', { name: 'Garlic Pasta', level: 1 })).toBeVisible();
});

test('searching from a meal page opens the chosen meal', async ({ page }) => {
  await page.goto('meals/52772');
  await expect(page.getByRole('heading', { name: 'Teriyaki Chicken Casserole', level: 1 })).toBeVisible();
  const search = page.getByRole('combobox', { name: 'Search meals' });

  await search.fill('gar');
  await expect(page.getByRole('option', { name: /Garlic Pasta/ })).toBeVisible();
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/meals\/52000$/);
  await expect(page.getByRole('heading', { name: 'Garlic Pasta', level: 1 })).toBeVisible();
});

test('voice search fills the box and searches', async ({ page }) => {
  // A stand-in for the browser's speech recognition that "hears" one phrase.
  await page.addInitScript(() => {
    class FakeRecognition {
      onstart = () => {};
      onresult = (_event: unknown) => {};
      onend = () => {};
      start() {
        this.onstart();
        const result = Object.assign([{ transcript: 'garlic', confidence: 0.9 }], { isFinal: true });
        setTimeout(() => {
          this.onresult({ resultIndex: 0, results: [result] });
          this.onend();
        }, 100);
      }
      stop() {}
    }
    Object.assign(window, { SpeechRecognition: FakeRecognition });
  });
  await page.goto('./');

  await page.getByRole('button', { name: 'Search by voice' }).click();
  await expect(page).toHaveURL(/\/meals\?q=garlic$/);
  await expect(page.getByRole('combobox', { name: 'Search meals' })).toHaveValue('garlic');
});

test('a meal opens from a direct link with steps, ingredients and actions', async ({ page }) => {
  await page.goto('meals/52772');

  await expect(page).toHaveTitle('Teriyaki Chicken Casserole · Feast Finder');
  await expect(page.getByRole('heading', { name: 'Teriyaki Chicken Casserole', level: 1 })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Bake for 35 minutes.' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Salt/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cuisine: Japan' })).toHaveAttribute('href', /\/cuisines\/Japan$/);

  await page.getByRole('checkbox', { name: 'Got Salt' }).check();
  await page.getByText('Bake for 35 minutes.').click();
  await expect(page.getByRole('checkbox', { name: 'Bake for 35 minutes.' })).toBeChecked();
  await expectNoSeriousA11yIssues(page);
});

test('long meal lists show a count and are split into pages', async ({ page }) => {
  await page.goto('categories/Dessert');

  await expect(page.getByText('30 meals', { exact: true })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(24);

  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL(/\/categories\/Dessert\?page=2$/);
  await expect(page.getByRole('article')).toHaveCount(6);
  await expect(page.getByRole('link', { name: 'Dessert 30' })).toBeVisible();
});

test('category info opens in a centred dialog', async ({ page }) => {
  await page.goto('categories');
  await page.getByRole('button', { name: 'About Chicken' }).click();

  const dialog = page.getByRole('dialog', { name: 'Chicken' });
  await expect(dialog).toContainText('Birds.');
  const box = (await dialog.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(2);
  expect(Math.abs(box.y + box.height / 2 - viewport.height / 2)).toBeLessThan(2);

  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();

  // Focus goes back to the button, and Escape or a click outside closes it as well.
  const about = page.getByRole('button', { name: 'About Chicken' });
  await expect(about).toBeFocused();
  await about.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await about.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
});

test('favourites are saved and listed', async ({ page }) => {
  await page.goto('meals/52772');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'true');

  await openMenuIfCollapsed(page);
  await page.getByRole('link', { name: 'Favourites' }).first().click();

  await expect(page.getByRole('heading', { name: 'Favourites', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Teriyaki Chicken Casserole' })).toBeVisible();
});

test('recipes and lists come from the saved copy when the API is down', async ({ page }) => {
  await mockApi(page, { failures: Infinity, saved: true });
  await page.goto('meals/52772');
  await expect(page.getByRole('heading', { level: 1, name: 'Teriyaki Chicken Casserole' })).toBeVisible();
  await expect(page.getByText('Combine soy sauce and water.')).toBeVisible();
  await page.goto('categories/Chicken');
  await expect(page.getByRole('link', { name: /Green Curry/ })).toBeVisible();
  await page.goto('categories');
  await expect(page.getByRole('link', { name: /Pasta/ }).first()).toBeVisible();
});

test('a failed request shows an error that can be retried', async ({ page }) => {
  await page.unrouteAll();
  // $fetch retries a failed GET once, so two failures are needed to reach the error state.
  await mockApi(page, { failures: 2 });
  await page.goto('meals/52772');

  await expect(page.getByText('Something went wrong')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Teriyaki Chicken Casserole', level: 1 })).toBeVisible();
});

test('unknown pages show the 404 page', async ({ page }) => {
  await page.goto('does-not-exist');

  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('button', { name: 'Home' }).click();
  await expect(page.getByRole('heading', { name: 'Recommended meals' })).toBeVisible();
});

test('ingredients filter by type, and the fridge picker shows each type', async ({ page }) => {
  await page.goto('ingredients');

  await expect(page.getByText('3 ingredients', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Ingredient type' }).selectOption('Meat');
  await expect(page).toHaveURL(/type=Meat/);
  await expect(page.getByText('1 ingredient', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chicken', exact: true })).toBeVisible();

  await page.goto('fridge');
  await page.getByRole('combobox', { name: 'Add an ingredient' }).fill('chick');
  await expect(page.getByRole('option', { name: 'chicken Meat' })).toBeVisible();
});

test('the fridge ranks meals by what is at home and shows what is missing', async ({ page }) => {
  await page.goto('fridge');

  const input = page.getByRole('combobox', { name: 'Add an ingredient' });
  for (const ingredient of ['garlic', 'rice']) {
    await input.fill(ingredient);
    await input.press('Enter');
  }

  await expect(page).toHaveURL(/with=garlic%2Crice|with=garlic,rice/);
  await expect(page.getByRole('heading', { name: '3 matching meals' })).toBeVisible();
  const curry = page.getByRole('article').filter({ hasText: 'Green Curry' });
  await expect(curry.getByText('You have 2 of 3')).toBeVisible();
  await expect(curry.getByText('Missing: chicken')).toBeVisible();

  // The olive oil in the pasta counts as at home until the box is unticked.
  const pasta = page.getByRole('article').filter({ hasText: 'Garlic Pasta' });
  await expect(pasta.getByText('Missing: pasta', { exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: /I have salt/ }).uncheck();
  await expect(page).toHaveURL(/staples=no/);
  await expect(pasta.getByText('Missing: pasta, olive oil')).toBeVisible();

  await input.fill('chicken');
  await input.press('Enter');
  await expect(page.getByRole('article').first()).toContainText('You have everything');
  await expectNoSeriousA11yIssues(page);
});

test('cuisines list countries and open their meals', async ({ page }) => {
  await page.goto('cuisines');

  await page.getByRole('link', { name: /Thailand/ }).click();
  await expect(page.getByRole('heading', { name: 'Thailand cuisine', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Green Curry' })).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});

test.describe('with the operating system in dark mode', () => {
  test.use({ colorScheme: 'dark' });

  // One test per page: axe scans are slow, and separate tests run in parallel.
  for (const path of ['./', 'meals/52772', 'about', 'categories', 'fridge', 'shopping-list', 'nope']) {
    test(`${path} keeps readable contrast`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoSeriousA11yIssues(page);
    });
  }

  test('the theme toggle switches between system, light and dark and is remembered', async ({ page }) => {
    await page.goto('about');
    const html = page.locator('html');
    await expect(html).toHaveClass(/dark/);

    await page.getByRole('button', { name: /Theme: system/ }).click();
    await expect(html).not.toHaveClass(/dark/);
    await page.getByRole('button', { name: /Theme: light/ }).click();
    await expect(html).toHaveClass(/dark/);

    await page.reload();
    await expect(page.getByRole('button', { name: /Theme: dark/ })).toBeVisible();
    await expect(html).toHaveClass(/dark/);
  });
});

test('shared links preview the page they open, without duplicate tags once the app runs', async ({ page, request }) => {
  const html = await (await request.get('meals/52772/')).text();
  expect(html).toContain('<title>Teriyaki Chicken Casserole · Feast Finder</title>');
  expect(html).toMatch(/og:image" content="https:\/\/www\.themealdb\.com/);
  expect(await (await request.get('planner/')).text()).toContain('<meta name="robots" content="noindex">');
  expect(await (await request.get('robots.txt')).text()).toContain('sitemap.xml');

  await page.goto('meals/52772/');
  await expect(page.getByRole('heading', { name: 'Teriyaki Chicken Casserole', level: 1 })).toBeVisible();
  for (const tag of ['title', 'link[rel="canonical"]', 'meta[name="description"]', 'meta[property="og:url"]']) {
    await expect(page.locator(`head ${tag}`)).toHaveCount(1);
  }
});
