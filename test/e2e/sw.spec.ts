import { expect, test, type Page } from '@playwright/test';
import { mockApi } from './mocks';

// The default headless browser has no notifications; the full one has them.
test.use({ serviceWorkers: 'allow', channel: 'chromium' });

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

test('tapping a timer notification goes back to the open app', async ({ page, context }) => {
  await context.grantPermissions(['notifications']);
  await mockApi(page);
  await visitWithWorker(page);
  await page.clock.install();
  await page.goto('meals/52772');
  await page.getByRole('button', { name: 'Start a timer for 35 minutes' }).click();
  await page.clock.fastForward('35:01');
  await expect(page.getByRole('list', { name: 'Cooking timers' }).getByRole('alert')).toHaveText('Done');

  // Browsers only let a real tap focus a window, so record the call instead.
  const tap = () =>
    context.serviceWorkers()[0]!.evaluate(async () => {
      const worker = self as unknown as {
        registration: ServiceWorkerRegistration;
        WindowClient: { prototype: { url: string; focus: () => Promise<void> } };
        NotificationEvent: new (type: string, init: { notification: Notification }) => Event;
      };
      const [notification] = await worker.registration.getNotifications();
      if (!notification) return 'no notification';
      return new Promise<string>(resolve => {
        worker.WindowClient.prototype.focus = async function () {
          resolve(`${notification.data.url} ${new URL(this.url).pathname}`);
        };
        self.dispatchEvent(new worker.NotificationEvent('notificationclick', { notification }));
      });
    });
  await expect.poll(tap).toBe('/meals/52772 /meals/52772');
});
