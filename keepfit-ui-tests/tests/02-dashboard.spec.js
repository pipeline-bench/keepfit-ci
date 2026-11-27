/**
 * 02 – Dashboard: greeting, quick step entry, stats, chart,
 * diet plans card and body metrics card.
 */
const { test, expect } = require('../utils/fixtures');
const calc = require('../utils/calculations');
const { isoDate, dietClient } = require('../utils/testData');

test.describe('Dashboard', () => {
  test('shows a greeting with the user name and today\'s date', async ({ page, dashboardPage, loggedIn }) => {
    await dashboardPage.open();
    await expect(dashboardPage.heading).toHaveText(/^Good (morning|afternoon|evening), Quinn/);
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    await expect(page.getByText(today)).toBeVisible();
  });

  test('asks a new user to complete the profile', async ({ dashboardPage, loggedIn }) => {
    await dashboardPage.open();
    await expect(dashboardPage.infoAlert).toContainText('Add your height and weight');
    await expect(dashboardPage.bodyMetricsCard).toContainText('Add your body details');
  });

  test('quick add saves today\'s steps and updates the progress ring', async ({ dashboardPage, loggedInWithProfile }) => {
    const { height_cm, weight_kg } = loggedInWithProfile.profile;
    const steps = 8500;
    const expectedKcal = calc.stepsToCalories(steps, weight_kg, height_cm);

    await dashboardPage.open();
    await expect(dashboardPage.ringSteps).toHaveText('0');
    await dashboardPage.quickAddSteps(steps);

    await expect(dashboardPage.successAlert).toContainText('Saved 8,500 steps');
    await expect(dashboardPage.ringSteps).toHaveText('8,500');
    await expect(dashboardPage.ringGoal).toHaveText('of 10,000 steps');
    expect(calc.toNumber(await dashboardPage.todayCalories.innerText())).toBeCloseTo(expectedKcal, 0);
  });

  test('stat cards show weekly totals and the best day', async ({ api, dashboardPage, loggedInWithProfile }) => {
    await api.addSteps(loggedInWithProfile.token, isoDate(0), 6000);
    await api.addSteps(loggedInWithProfile.token, isoDate(1), 12000);

    await dashboardPage.open();
    await expect(dashboardPage.statValue('This week')).toContainText('18,000');
    await expect(dashboardPage.statValue('Best day')).toContainText('12,000');
    await expect(dashboardPage.statValue('Goal streak')).toContainText('day');
    await expect(dashboardPage.statValue('Weekly calories')).toContainText('kcal');
  });

  test('chart shows the last 7 days', async ({ dashboardPage, loggedIn }) => {
    await dashboardPage.open();
    await expect(dashboardPage.chart).toBeVisible();
    await expect(dashboardPage.chartBars).toHaveCount(7);
  });

  test('body metrics card shows BMI from the profile', async ({ dashboardPage, loggedInWithProfile }) => {
    const { height_cm, weight_kg } = loggedInWithProfile.profile;
    const expectedBmi = calc.bmi(height_cm, weight_kg);

    await dashboardPage.open();
    expect(calc.toNumber(await dashboardPage.metric('BMI').innerText())).toBeCloseTo(expectedBmi, 1);
    await expect(dashboardPage.bodyMetricsCard).toContainText(calc.bmiCategory(expectedBmi));
  });

  test('diet plans card lists a plan and opens it', async ({ page, api, dashboardPage, loggedIn }) => {
    await api.createDietPlan(loggedIn.token, dietClient);

    await dashboardPage.open();
    await dashboardPage.dietPlansCard.getByRole('link', { name: /Gabi's Weight Loss Plan/ }).click();
    await expect(page).toHaveURL(/\/diet\/\d+$/);
  });

  test('"Log steps" button opens the Steps page', async ({ page, dashboardPage, loggedIn }) => {
    await dashboardPage.open();
    await dashboardPage.logStepsLink.click();
    await expect(page).toHaveURL(/\/steps$/);
  });

  test('sidebar menu navigates between all pages', async ({ page, dashboardPage, loggedIn }) => {
    await dashboardPage.open();
    const menu = [
      ['Steps', /\/steps$/, 'Steps'],
      ['Diet Plans', /\/diet$/, 'Diet Plans'],
      ['Profile', /\/profile$/, 'Profile'],
      ['Dashboard', /\/dashboard$/, /Good/],
    ];
    for (const [item, url, heading] of menu) {
      await dashboardPage.goTo(item);
      await expect(page).toHaveURL(url);
      await expect(dashboardPage.heading).toHaveText(heading);
    }
  });
});
