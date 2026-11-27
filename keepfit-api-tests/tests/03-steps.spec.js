/**
 * 03 – Steps: logging daily steps, calories burned, history, delete and summary.
 */
const { test, expect } = require('../utils/fixtures');
const calc = require('../utils/calculations');
const { defaultProfile, isoDate } = require('../utils/testData');
const { expectShape, expectValidationError, expectError, stepShape } = require('../utils/validators');

const { height_cm: H, weight_kg: W } = defaultProfile;

test.describe('Steps – log and history', () => {
  test('logging steps returns distance and calories from the formula', async ({ profiledApi }) => {
    const res = await profiledApi.steps.log(isoDate(0), 8500, 'Morning walk');
    expect(res.status()).toBe(200);
    const entry = await res.json();
    expectShape(entry, stepShape);
    expect(entry).toMatchObject({ date: isoDate(0), steps: 8500, note: 'Morning walk' });
    expect(entry.distance_km).toBe(calc.distanceKm(8500, H));
    expect(entry.calories).toBe(calc.calories(8500, W, H));
  });

  test('calorie preview matches the saved value', async ({ profiledApi }) => {
    const preview = await (await profiledApi.steps.preview(12000)).json();
    expect(preview).toEqual({ steps: 12000, distance_km: calc.distanceKm(12000, H), calories: calc.calories(12000, W, H) });
  });

  test('without a profile the default height and weight are used', async ({ api }) => {
    const preview = await (await api.steps.preview(10000)).json();
    expect(preview.distance_km).toBe(calc.distanceKm(10000, 170));
    expect(preview.calories).toBe(calc.calories(10000, 70, 170));
  });

  test('logging the same day again updates the entry instead of adding one', async ({ profiledApi }) => {
    const first = await (await profiledApi.steps.log(isoDate(1), 4000)).json();
    const second = await (await profiledApi.steps.log(isoDate(1), 6500)).json();
    expect(second.id).toBe(first.id);
    const list = await (await profiledApi.steps.list(7)).json();
    expect(list.filter((e) => e.date === isoDate(1))).toHaveLength(1);
    expect(list[0].steps).toBe(6500);
  });

  test('history is newest first and respects the days filter', async ({ profiledApi }) => {
    for (const [ago, steps] of [[0, 9000], [2, 7000], [10, 5000]]) await profiledApi.steps.log(isoDate(ago), steps);
    const week = await (await profiledApi.steps.list(7)).json();
    expect(week.map((e) => e.date)).toEqual([isoDate(0), isoDate(2)]);
    const month = await (await profiledApi.steps.list(30)).json();
    expect(month).toHaveLength(3);
  });

  test('an entry can be deleted once', async ({ profiledApi }) => {
    const entry = await (await profiledApi.steps.log(isoDate(3), 3000)).json();
    expect((await profiledApi.steps.remove(entry.id)).status()).toBe(204);
    expect(await (await profiledApi.steps.list(30)).json()).toHaveLength(0);
    await expectError(await profiledApi.steps.remove(entry.id), 404, 'Entry not found.');
  });
});

test.describe('Steps – validation', () => {
  test('a future date is rejected', async ({ api }) => {
    await expectError(await api.steps.log(isoDate(-2), 5000), 400, 'You cannot log steps for a future date.');
  });

  test('step counts and notes out of range are rejected with 422', async ({ api }) => {
    await expectValidationError(await api.steps.log(isoDate(0), -1), 'steps');
    await expectValidationError(await api.steps.log(isoDate(0), 150001), 'steps');
    await expectValidationError(await api.steps.log(isoDate(0), 100, 'x'.repeat(201)), 'note');
    await expectValidationError(await api.steps.log('2026-13-40', 100), 'date');
  });
});

test.describe('Steps – summary', () => {
  test('summary shows today, the week, the goal progress and the streak', async ({ profiledApi }) => {
    const goal = defaultProfile.daily_step_goal; // 8000
    await profiledApi.steps.log(isoDate(0), 6000);
    await profiledApi.steps.log(isoDate(1), 9000);
    await profiledApi.steps.log(isoDate(2), 8000);

    const res = await profiledApi.steps.summary();
    expect(res.status()).toBe(200);
    const s = await res.json();
    expect(s).toMatchObject({
      today_steps: 6000,
      daily_goal: goal,
      goal_progress: calc.pyRound((6000 / goal) * 100, 1),
      week_steps: 23000,
      total_entries: 3,
      avg_daily_steps: calc.pyRound(23000 / 3),
      // today is below the goal, so the streak counts yesterday and the day before
      streak_days: 2,
    });
    expect(s.today_calories).toBe(calc.calories(6000, W, H));
    expect(s.best_day.steps).toBe(9000);
    expect(s.last_7_days).toHaveLength(7);
    expect(s.last_7_days[6]).toMatchObject({ date: isoDate(0), steps: 6000 });
  });
});
