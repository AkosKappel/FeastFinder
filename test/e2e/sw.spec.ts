import { expect, test, type Page } from '@playwright/test';
import { mockApi } from './mocks';

test.use({ serviceWorkers: 'allow' });

const visitWithWorker = async (page: Page) => {
  await page.goto('about');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
};

test('a photo that failed once is asked for again', async ({ page, context }) => {
  await mockApi(page);
  await page.unroute('https://www.themealdb.com/images/**');
  let broken = true;
  // On the context, so that it also answers the service worker.
  await context.route('https://www.themealdb.com/images/**', route =>
    route.fulfill({
      status: broken ? 500 : 200,
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'image/svg+xml',
      body: broken ? '' : '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
    }),
  );
  await visitWithWorker(page);

  const photo = page.getByRole('img', { name: 'Teriyaki Chicken Casserole' });
  await page.goto('meals/52772');
  await expect(photo).toHaveAttribute('src', /meal-placeholder/);

  broken = false;
  await page.reload();
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(10);
  await expect(photo).toHaveAttribute('src', /themealdb/);
});
