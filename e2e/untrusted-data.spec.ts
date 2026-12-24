import { test, expect, Page } from '@playwright/test';
import { mockGoogleSignIn, createMockJwt } from './fixtures/auth';

// Text from emails and web pages must show as text, not run as HTML.
const SCRIPT = '<img src=x onerror="window.__ran=true">';
const day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
const place = { name: SCRIPT, address: SCRIPT, map_link: 'javascript:alert(1)' };
const workout = { date: day, time: '7:00 AM', location: place, description: `</textarea>${SCRIPT}` };

const json = (page: Page, url: string, data: unknown) =>
  page.route(url, route => route.fulfill({ contentType: 'application/json', body: JSON.stringify(data) }));

async function expectShownAsText(page: Page, selector: string) {
  await expect(page.locator(selector).first()).toContainText('onerror');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as any).__ran)).toBeUndefined();
  expect(await page.locator('a[href^="javascript:"]').count()).toBe(0);
}

for (const path of ['/index.html', '/calendar.html']) {
  test(`${path} shows workout text as text`, async ({ page }) => {
    await json(page, '**/data/workouts.json', [workout]);
    await page.goto(path);
    await expectShownAsText(page, '.workout-item');
  });
}

test('races.html shows race text as text', async ({ page }) => {
  await json(page, '**/data/races.json', [{
    id: SCRIPT, name: SCRIPT, date: day, time: SCRIPT, distance: SCRIPT, description: SCRIPT, location: place,
    website_url: 'javascript:alert(1)', registration_url: 'javascript:alert(1)',
  }]);
  await page.goto('/races.html');
  await expectShownAsText(page, '.race-item');
});

test('race-results.html shows event names as text and finds the new year', async ({ page }) => {
  const year = String(new Date().getFullYear());
  await json(page, '**/data/race-results/years.json', ['2025']);
  await json(page, `**/data/race-results/${year}.json`, [{ event_name: SCRIPT, date: `${year}-01-01`, results: [] }]);
  await page.goto('/race-results.html');
  await expect(page.locator('.tab-button').first()).toHaveText(year);
  await expectShownAsText(page, '.tab-content.active');
});

test('admin page shows loaded workouts and AI emails as text', async ({ page }) => {
  await mockGoogleSignIn(page);
  await page.route('**/mhr-admin-api/**', route => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify(route.request().url().includes('/workouts') ? [workout]
      : route.request().url().includes('/chat') ? { response: `Subject: Hi\n\n${SCRIPT} [x](javascript:alert(1)) **bold**` }
        : {}),
  }));
  await page.goto('/admin.html');
  await page.evaluate(token => localStorage.setItem('mhr_auth', JSON.stringify({
    token, name: 'Test User', picture: '', email: 'test@example.com',
  })), createMockJwt());
  await page.reload();
  await page.waitForSelector('#admin-main.visible');
  await page.evaluate(() => (window as any).loadExistingWorkouts());
  await expect(page.locator('textarea[id^="desc-"]')).toHaveValue(workout.description);
  await page.fill('#chat-input', 'write the email');
  await page.click('#chat-send-btn');
  await expect(page.locator('#email-body strong')).toHaveText('bold');
  await expectShownAsText(page, '#email-body');
});
