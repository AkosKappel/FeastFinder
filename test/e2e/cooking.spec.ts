import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mockApi, teriyaki } from './mocks';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test('measures switch between units and stay switched', async ({ page }) => {
  await page.goto('meals/52772');
  const ingredients = page.getByRole('region', { name: 'Ingredients' });
  await expect(ingredients.getByText('3/4 cup')).toBeVisible();

  await ingredients.getByText('Metric').click();
  await expect(ingredients.getByText('180 ml')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('region', { name: 'Ingredients' }).getByText('180 ml')).toBeVisible();
});

test('a scaled recipe keeps its amounts in cooking mode and on the shopping list', async ({ page }) => {
  await page.goto('meals/52772');
  const ingredients = page.getByRole('region', { name: 'Ingredients' });
  await ingredients.getByText('2×', { exact: true }).click();
  await expect(ingredients.getByText('1 ½ cups')).toBeVisible();
  await expect(ingredients.getByRole('status')).toContainText('Measures are for 2× the recipe');

  await page.getByRole('button', { name: 'Cooking mode' }).click();
  await expect(page.getByRole('dialog').getByText('1 ½ cups')).toBeVisible();
  await page.getByRole('button', { name: /Exit/ }).click();

  await ingredients.getByRole('button', { name: 'Add to shopping list' }).click();
  await ingredients.getByText('3×', { exact: true }).click();
  await ingredients.getByRole('button', { name: 'Add to shopping list' }).click();
  await ingredients.getByRole('link', { name: 'shopping list', exact: true }).click();
  await expect(page.getByText('2 ¼ cups for Teriyaki Chicken Casserole')).toBeVisible();
});

test('ingredients still needed go on the shopping list', async ({ page }) => {
  await page.goto('meals/52772');
  await page.getByRole('checkbox', { name: 'Got water' }).check();
  await page.getByRole('button', { name: 'Add the rest to shopping list' }).click();
  await page.getByRole('link', { name: 'shopping list', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Shopping list', level: 1 })).toBeVisible();
  await expect(page.getByText('2 items to buy', { exact: true })).toBeVisible();
  await expect(page.getByText('3/4 cup for Teriyaki Chicken Casserole')).toBeVisible();
  await expect(page.getByText('water', { exact: true })).toHaveCount(0);

  await page.getByRole('checkbox', { name: /Salt/ }).check();
  await expect(page.getByText('1 item to buy', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Remove bought' }).click();
  await expect(page.getByRole('checkbox')).toHaveCount(1);

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter(violation => violation.impact === 'serious' || violation.impact === 'critical')).toEqual([]);
});

test('an ingredient listed twice is ticked off once per line', async ({ page }) => {
  const meal = { ...teriyaki, strIngredient3: 'Water', strMeasure3: '2 cups' };
  await page.route('**/lookup.php*', route =>
    route.fulfill({ json: { meals: [{ ...meal, strIngredient2: 'Water' }] } }),
  );
  await page.goto('meals/52772');

  const water = page.getByRole('checkbox', { name: 'Got Water' });
  await water.first().check();
  await expect(water.last()).not.toBeChecked();

  // The line still missing goes on the shopping list, with its own amount.
  await page.getByRole('button', { name: 'Add the rest to shopping list' }).click();
  await page.getByRole('link', { name: 'shopping list', exact: true }).click();
  await expect(page.getByText('2 cups for Teriyaki Chicken Casserole')).toBeVisible();
});

test('a timer starts from a step and rings when done', async ({ page }) => {
  await page.clock.install();
  await page.goto('meals/52772');

  await page.getByRole('button', { name: 'Start a timer for 35 minutes' }).click();
  const panel = page.getByRole('list', { name: 'Cooking timers' });
  await expect(panel.getByText('35:00')).toBeVisible();

  // The page clock keeps ticking in real time between steps, so the countdown can be a second off.
  const countdown = panel.getByText(/^\d+:\d\d$/);
  await page.clock.fastForward('10:00');
  await expect(countdown).toHaveText(/^2[45]:\d\d$/);
  await page.getByRole('button', { name: /Pause the timer for 35 minutes/ }).click();
  const paused = await countdown.textContent();
  await page.clock.fastForward('10:00');
  await expect(countdown).toHaveText(paused!);

  await page.getByRole('button', { name: /Resume the timer for 35 minutes/ }).click();
  await page.clock.fastForward('25:01');
  await expect(panel.getByRole('alert')).toHaveText('Done');

  // Timers stay on screen while browsing other pages.
  await page.getByRole('link', { name: 'Cuisine: Japan' }).click();
  await expect(page.getByRole('heading', { name: 'Japan cuisine' })).toBeVisible();
  await expect(panel.getByText('Teriyaki Chicken Casserole')).toBeVisible();
});

test('the same cooking time twice in a step gives two timers', async ({ page }) => {
  const meal = { ...teriyaki, strInstructions: 'Fry for 5 minutes, then turn and fry for 5 minutes.' };
  await page.route('**/lookup.php*', route => route.fulfill({ json: { meals: [meal] } }));
  await page.goto('meals/52772');

  const startButtons = page.getByRole('button', { name: 'Start a timer for 5 minutes' });
  await expect(startButtons).toHaveCount(2);
  await startButtons.last().click();
  await expect(startButtons).toHaveCount(1);
  await startButtons.click();
  await expect(page.getByRole('list', { name: 'Cooking timers' }).getByRole('listitem')).toHaveCount(2);
});

test('reading aloud can jump between steps', async ({ page }) => {
  // A stand-in for the browser's speech synthesis that never finishes a step on its own.
  await page.addInitScript(() => {
    const spoken: string[] = [];
    Object.assign(window, { spoken });
    class Utterance {
      onstart?: () => void;
      constructor(public text: string) {}
    }
    const queue: Utterance[] = [];
    Object.assign(window, { SpeechSynthesisUtterance: Utterance });
    // speechSynthesis is a read-only getter, so it has to be redefined.
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak: (utterance: Utterance) => {
          queue.push(utterance);
          if (queue.length === 1) {
            spoken.push(utterance.text);
            utterance.onstart?.();
          }
        },
        // Like in browsers, cancel() clears the queue but does not end a pause.
        paused: false,
        cancel: () => (queue.length = 0),
        pause() {
          this.paused = true;
        },
        resume() {
          this.paused = false;
        },
      },
    });
  });
  await page.goto('meals/52772');
  const current = page.locator('li[aria-current="step"]');

  await page.getByRole('button', { name: 'Read aloud', exact: true }).click();
  await expect(current).toContainText('Preheat oven');

  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(current).toContainText('Combine soy sauce');
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(current).toContainText('Bake for 35 minutes');
  await expect(page.getByRole('button', { name: 'Next step' })).toBeDisabled();

  await page.getByRole('button', { name: 'Previous step' }).click();
  await expect(current).toContainText('Combine soy sauce');

  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.getByRole('button', { name: 'Read aloud from step 1' }).click();
  expect(await page.evaluate(() => speechSynthesis.paused)).toBe(false);
  await expect(current).toContainText('Preheat oven');
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual([
    'Preheat oven to 350° F.',
    'Combine soy sauce and water.',
    'Bake for 35 minutes.',
    'Combine soy sauce and water.',
    'Preheat oven to 350° F.',
  ]);
});

test('cooking mode shows one step at a time', async ({ page }) => {
  await page.goto('meals/52772');
  await page.getByRole('button', { name: 'Cooking mode' }).click();

  const dialog = page.getByRole('dialog', { name: 'Teriyaki Chicken Casserole' });
  await expect(dialog.getByRole('heading', { name: 'Gather the ingredients' })).toBeVisible();

  await dialog.getByRole('button', { name: 'Start cooking' }).click();
  await expect(dialog.getByText('Step 1 of 3')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByText('Step 3 of 3')).toBeVisible();
  await expect(dialog.getByText('Bake for 35 minutes.')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Start a timer for 35 minutes' })).toBeVisible();

  await dialog.getByRole('checkbox', { name: 'Step done' }).check();
  await dialog.getByRole('button', { name: 'Finish' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('checkbox', { name: 'Bake for 35 minutes.' })).toBeChecked();
});

test('arrow keys still move between steps after ticking one off', async ({ page }) => {
  await page.goto('meals/52772');
  await page.getByRole('button', { name: 'Cooking mode' }).click();
  const dialog = page.getByRole('dialog', { name: 'Teriyaki Chicken Casserole' });
  await dialog.getByRole('button', { name: 'Start cooking' }).click();

  await dialog.getByRole('checkbox', { name: 'Step done' }).check();
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByText('Step 2 of 3')).toBeVisible();
});

test('a short loss of connection keeps the cooking progress', async ({ page, context }) => {
  await page.goto('meals/52772');
  await page.getByRole('checkbox', { name: 'Got water' }).check();
  await page.getByRole('button', { name: 'Cooking mode' }).click();
  const dialog = page.getByRole('dialog', { name: 'Teriyaki Chicken Casserole' });
  await dialog.getByRole('button', { name: 'Start cooking' }).click();

  await context.setOffline(true);
  await expect(page.getByText('You are offline.')).toBeAttached();
  await context.setOffline(false);
  await expect(page.getByText('You are offline.')).not.toBeAttached();

  await expect(dialog.getByText('Step 1 of 3')).toBeVisible();
  await dialog.getByRole('button', { name: /Exit/ }).click();
  await expect(page.getByRole('checkbox', { name: 'Got water' })).toBeChecked();
});
