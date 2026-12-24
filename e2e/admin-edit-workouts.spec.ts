import { test, expect, type Page } from '@playwright/test';
import { loginViaGSI } from './fixtures/auth';

const DATE = '2099-10-15';
const SAVED = {
  date: DATE,
  time: '5:20 AM',
  location: { name: 'Lehigh Park', address: 'Lehigh Park', map_link: '' },
  description: '6 x 800m',
};

/** Serves one saved workout, and records what the page saves. */
async function openWithSavedWorkout(page: Page, chatReply = '') {
  await loginViaGSI(page);
  const saves: any[] = [];
  await page.route('**/chat', (route) => route.fulfill({ json: { response: chatReply } }));
  await page.route('**/workouts', (route) => {
    if (route.request().method() !== 'POST') return route.fulfill({ json: [SAVED] });
    saves.push(route.request().postDataJSON().workouts);
    return route.fulfill({ json: { status: 'ok', workouts_count: 1 } });
  });
  await page.evaluate(() => (window as any).loadExistingWorkouts());
  await expect(page.locator('.workout-card')).toHaveCount(1);
  return { saves, save: () => page.evaluate(() => (window as any).saveWorkouts()) };
}

test('an edited workout says which saved one it replaces, also on the next save', async ({ page }) => {
  const { saves, save } = await openWithSavedWorkout(page);
  const time = page.locator('select[id^="time-"]');

  await time.selectOption('6:00 AM');
  await save();
  await time.selectOption('6:30 AM');
  await save();

  expect(saves.map(([w]) => [w.time, w.replaces])).toEqual([
    ['6:00 AM', { date: DATE, time: '5:20 AM', location: 'Lehigh Park' }],
    ['6:30 AM', { date: DATE, time: '6:00 AM', location: 'Lehigh Park' }],
  ]);
});

test('a new workout replaces nothing', async ({ page }) => {
  const { saves, save } = await openWithSavedWorkout(page);
  await page.evaluate((date) => (window as any).addWorkoutCard({
    date, time: '5:00 AM', location_name: 'Lehigh Park', description: 'Group A',
  }), DATE);
  await save();
  expect(saves[0].map((w: any) => [w.time, w.replaces?.time])).toEqual([
    ['5:20 AM', '5:20 AM'], ['5:00 AM', undefined],
  ]);
});

test('a restored draft still knows which workout it edits', async ({ page }) => {
  const { saves, save } = await openWithSavedWorkout(page);
  await page.locator('select[id^="time-"]').selectOption('6:00 AM');
  await page.evaluate(() => (window as any).restoreDraft());
  await save();
  expect(saves[0][0].replaces.time).toBe('5:20 AM');
});

test('a workout changed by the AI chat replaces the saved one', async ({ page }) => {
  const update = [{ date: DATE, time: '7:00 AM', location_name: 'Lehigh Park', description: '6 x 800m' }];
  const { saves, save } = await openWithSavedWorkout(
    page, `Moved it.\n<!-- WORKOUT_UPDATE\n${JSON.stringify(update)}\n-->`);
  await page.locator('#chat-input').fill('Make it 7 AM');
  await page.evaluate(() => (window as any).sendChat());
  await save();
  expect(saves[0].map((w: any) => [w.time, w.replaces.time])).toEqual([['7:00 AM', '5:20 AM']]);
});

test('a custom time is asked for once', async ({ page }) => {
  const { saves, save } = await openWithSavedWorkout(page);
  let prompts = 0;
  page.on('dialog', (dialog) => { prompts++; return dialog.accept('8:15 AM'); });
  await page.locator('select[id^="time-"]').selectOption('custom');
  await save();
  expect(prompts).toBe(1);
  expect(saves[0][0].time).toBe('8:15 AM');
});
