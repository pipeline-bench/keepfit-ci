/**
 * 05 – Steps: live calorie preview, logging, updating, editing,
 * deleting entries and the activity chart range.
 */
const { test, expect } = require('../utils/fixtures');
const calc = require('../utils/calculations');
const { isoDate } = require('../utils/testData');
const env = require('../config/env');

test.describe('Steps', () => {
  test('new user sees an empty history', async ({ stepsPage, loggedIn }) => {
    await stepsPage.open();
    await expect(stepsPage.heading).toHaveText('Steps');
    await expect(stepsPage.emptyHistory).toBeVisible();
    await expect(stepsPage.dateInput).toHaveValue(isoDate(0));
  });

  test('live preview shows calories and distance while typing', async ({ stepsPage, loggedInWithProfile }) => {
    const { height_cm, weight_kg } = loggedInWithProfile.profile;
    await stepsPage.open();
    await stepsPage.stepsInput.fill('8500');

    const kcal = calc.stepsToCalories(8500, weight_kg, height_cm);
    const km = calc.stepsToDistanceKm(8500, height_cm);
    await expect.poll(async () => calc.toNumber(await stepsPage.previewCalories.innerText())).toBeCloseTo(kcal, 0);
    expect(calc.toNumber(await stepsPage.previewDistance.innerText())).toBeCloseTo(km, 1);
  });

  test('logging steps shows a success message and a history row', async ({ stepsPage, loggedInWithProfile }) => {
    await stepsPage.open();
    await stepsPage.logSteps({ steps: 8500, note: 'Morning walk' });

    await expect(stepsPage.formSuccess).toContainText('8,500 steps saved');
    await expect(stepsPage.historyRows).toHaveCount(1);
    await expect(stepsPage.row('8,500')).toContainText('Morning walk');
    await expect(stepsPage.row('8,500')).toContainText('kcal');
  });

  test('logging the same date again updates the entry', async ({ stepsPage, loggedInWithProfile }) => {
    await stepsPage.open();
    await stepsPage.logSteps({ date: isoDate(1), steps: 4000 });
    await expect(stepsPage.row('4,000')).toBeVisible();

    await stepsPage.logSteps({ date: isoDate(1), steps: 7000 });
    await expect(stepsPage.row('7,000')).toBeVisible();
    await expect(stepsPage.row('4,000')).toHaveCount(0);
    await expect(stepsPage.historyRows).toHaveCount(1);
  });

  test('reaching the daily goal marks the row with "goal ✓"', async ({ stepsPage, loggedInWithProfile }) => {
    await stepsPage.open();
    await stepsPage.logSteps({ steps: 10500 });
    await expect(stepsPage.row('10,500')).toContainText('goal ✓');
  });

  test('edit button loads the entry into the form', async ({ api, stepsPage, loggedInWithProfile }) => {
    await api.addSteps(loggedInWithProfile.token, isoDate(2), 5200, 'Park run');

    await stepsPage.open();
    await stepsPage.editRow('5,200');
    await expect(stepsPage.dateInput).toHaveValue(isoDate(2));
    await expect(stepsPage.stepsInput).toHaveValue('5200');
    await expect(stepsPage.noteInput).toHaveValue('Park run');

    await stepsPage.stepsInput.fill('6200');
    await stepsPage.saveButton.click();
    await expect(stepsPage.row('6,200')).toContainText('Park run');
  });

  test('entry can be deleted', async ({ api, stepsPage, loggedInWithProfile }) => {
    await api.addSteps(loggedInWithProfile.token, isoDate(0), 3300);

    await stepsPage.open();
    await expect(stepsPage.row('3,300')).toBeVisible();
    await stepsPage.deleteRow('3,300');
    await expect(stepsPage.row('3,300')).toHaveCount(0);
    await expect(stepsPage.emptyHistory).toBeVisible();
  });

  test('range buttons switch between 7, 14 and 30 days', async ({ stepsPage, loggedIn }) => {
    await stepsPage.open();
    await expect(stepsPage.rangeButton(14)).toHaveClass(/active/);
    for (const days of [7, 30, 14]) {
      await stepsPage.rangeButton(days).click();
      await expect(stepsPage.rangeButton(days)).toHaveClass(/active/);
      await expect(stepsPage.chart.locator('.bar-col')).toHaveCount(days);
    }
  });

  test('API rejects steps for a future date', async ({ api, loggedIn }) => {
    const res = await api.raw('POST', env.api.steps, {
      token: loggedIn.token,
      data: { date: isoDate(-1), steps: 1000 },
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).detail).toBe('You cannot log steps for a future date.');
  });
});
