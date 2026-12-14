import { test, expect } from '@playwright/test';

const FEED_URL = 'https://milehighrunners.com/calendar.ics';

test.describe('Calendar subscribe bar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/calendar.html');
  });

  test('offers a webcal:// link for one-click Apple subscription', async ({ page }) => {
    const apple = page.locator('.calendar-subscribe-bar a.apple-btn');
    await expect(apple).toBeVisible();
    await expect(apple).toHaveAttribute('href', 'webcal://milehighrunners.com/calendar.ics');
  });

  test('hands Google the feed as an unencoded webcal:// cid', async ({ page }) => {
    const google = page.locator('.calendar-subscribe-bar a.google-btn');
    const href = await google.getAttribute('href');

    expect(href).toBe(
      'https://calendar.google.com/calendar/r?cid=webcal://milehighrunners.com/calendar.ics'
    );
    // The ?cid= deep link is not the same thing as the "From URL" box in Google's
    // settings: the box takes an https address, but cid= only recognises an
    // unencoded webcal:// URL. Give it an https URL, encoded or not, and Google
    // reads cid as one of its own calendar IDs and answers "Unable to add this
    // calendar, please check the URL".
    expect(href).toContain(`cid=webcal://${new URL(FEED_URL).host}`);
    expect(href).not.toContain('%3A%2F%2F');
  });

  test('offers a direct download of the feed', async ({ page }) => {
    const download = page.locator('.calendar-subscribe-bar a.ics-btn');
    await expect(download).toHaveAttribute('href', 'calendar.ics');
    await expect(download).toHaveAttribute('download', 'mhr-training.ics');
  });

  test('copies the feed URL to the clipboard and confirms', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    const button = page.locator('#copy-feed-btn');
    await expect(button).toContainText('Copy feed URL');
    await button.click();

    await expect(button).toContainText('Copied!');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toBe(FEED_URL);

    // Label returns to its original state
    await expect(button).toContainText('Copy feed URL', { timeout: 5000 });
  });

  test('shows the feed URL as selectable text and explains Google refresh lag', async ({ page }) => {
    const help = page.locator('.subscribe-help');
    await expect(help.locator('code.feed-url')).toHaveText(FEED_URL);

    await help.locator('summary').click();
    await expect(help).toContainText('Google');
    await expect(help).toContainText('own schedule');
    await expect(help).toContainText('Outlook');
  });

  test('serves the feed itself as a valid calendar', async ({ page }) => {
    const response = await page.request.get('/calendar.ics');
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toContain('BEGIN:VCALENDAR');
    expect(body).toContain('X-WR-CALNAME:Mile High Runners Training');
    expect(body).toContain('TZID:America/Denver');
    expect(body).toContain('END:VCALENDAR');
  });
});

test.describe('Races subscribe bar', () => {
  test('hands Google the feed as an unencoded webcal:// cid', async ({ page }) => {
    await page.goto('/races.html');

    const href = await page.locator('.calendar-subscribe-bar a.google-btn').getAttribute('href');
    expect(href).toBe(
      'https://calendar.google.com/calendar/r?cid=webcal://milehighrunners.com/data/races.ics'
    );
    expect(href).toContain('cid=webcal://milehighrunners.com');
    expect(href).not.toContain('%3A%2F%2F');
  });
});

test.describe('Google subscribe link on Android', () => {
  // The Google Calendar app base64-decodes cid, so Android gets the base64 of
  // the webcal:// URL instead of the URL itself (lib/google-calendar-link.js).
  test.use({
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36',
  });

  for (const [page_, feed] of [['/calendar.html', 'webcal://milehighrunners.com/calendar.ics'],
    ['/races.html', 'webcal://milehighrunners.com/data/races.ics']] as const) {
    test(`uses a base64 cid on ${page_}`, async ({ page }) => {
      await page.goto(page_);
      const href = await page.locator('a.google-btn').first().getAttribute('href');
      const cid = new URL(href ?? '').searchParams.get('cid') ?? '';
      expect(cid).not.toContain('webcal');
      expect(Buffer.from(cid, 'base64').toString('utf8')).toBe(feed);
    });
  }
});
