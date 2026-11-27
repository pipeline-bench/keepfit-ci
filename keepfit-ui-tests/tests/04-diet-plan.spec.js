/**
 * 04 – Diet plans: create (auto / manual), daily breakfast-lunch-dinner meals,
 * edit / add / delete meals, mark meals as eaten and delete a plan.
 */
const { test, expect } = require('../utils/fixtures');
const calc = require('../utils/calculations');
const { dietClient, sampleMeal } = require('../utils/testData');

const clientForm = { ...dietClient, forSomeoneElse: true, goalLabel: 'Lose weight', days: 7 };
const SLOTS = ['Breakfast', 'Lunch', 'Dinner'];

test.describe('Diet plans – create', () => {
  test('new user sees the empty state', async ({ dietPlansPage, loggedIn }) => {
    await dietPlansPage.open();
    await expect(dietPlansPage.heading).toHaveText('Diet Plans');
    await expect(dietPlansPage.emptyState).toBeVisible();
  });

  test('form shows BMI and calorie target before creating', async ({ dietPlansPage, loggedIn }) => {
    await dietPlansPage.open();
    await dietPlansPage.fillForm(clientForm);

    const expectedBmi = calc.bmi(dietClient.height_cm, dietClient.weight_kg);
    await expect(dietPlansPage.previewBmi).toHaveText(expectedBmi.toFixed(1));
    await expect
      .poll(async () => calc.toNumber(await dietPlansPage.previewTarget.innerText()))
      .toBe(calc.targetCalories(dietClient));
  });

  test('profile values are prefilled for "For me"', async ({ dietPlansPage, loggedInWithProfile }) => {
    await dietPlansPage.open();
    await expect(dietPlansPage.heightInput).toHaveValue(String(loggedInWithProfile.profile.height_cm));
    await expect(dietPlansPage.weightInput).toHaveValue(String(loggedInWithProfile.profile.weight_kg));
  });

  test('auto plan for a client has breakfast, lunch and dinner for every day', async ({ page, dietPlansPage, dietPlanDetailPage, loggedIn }) => {
    await dietPlansPage.open();
    await dietPlansPage.createPlan(clientForm);

    await expect(page).toHaveURL(/\/diet\/\d+$/);
    await expect(dietPlanDetailPage.heading).toHaveText("Gabi's Weight Loss Plan");
    await expect(dietPlanDetailPage.dayTabs).toHaveCount(7);
    expect(calc.toNumber(await dietPlanDetailPage.dailyTarget.innerText())).toBe(calc.targetCalories(dietClient));

    for (const day of [1, 4, 7]) {
      await dietPlanDetailPage.selectDay(day);
      for (const slot of SLOTS) {
        await expect(dietPlanDetailPage.meals(slot)).toHaveCount(1);
      }
    }
  });

  test('vegetarian option and custom title are saved', async ({ dietPlansPage, dietPlanDetailPage, loggedIn }) => {
    await dietPlansPage.open();
    await dietPlansPage.createPlan({
      ...clientForm,
      days: 3,
      vegetarian: true,
      title: 'Green Week',
      notes: 'No meat, drink 2 L water',
    });

    await expect(dietPlanDetailPage.heading).toHaveText('Green Week');
    await expect(dietPlanDetailPage.dayTabs).toHaveCount(3);
    await expect(dietPlanDetailPage.notes).toContainText('No meat, drink 2 L water');
  });

  test('manual plan starts empty and meals can be added', async ({ dietPlansPage, dietPlanDetailPage, loggedIn }) => {
    await dietPlansPage.open();
    await dietPlansPage.createPlan({ ...clientForm, days: 1, mode: 'manual', title: 'Manual Plan' });

    for (const slot of SLOTS) {
      await expect(dietPlanDetailPage.meals(slot)).toHaveCount(0);
    }
    await dietPlanDetailPage.addMeal('Lunch', sampleMeal);
    await expect(dietPlanDetailPage.meal('Lunch', sampleMeal.name)).toBeVisible();
    await expect(dietPlanDetailPage.slotCalories('Lunch')).toHaveText('560');
    await expect(dietPlanDetailPage.daySummary).toContainText('560 of');
  });
});

test.describe('Diet plans – manage meals', () => {
  test.beforeEach(async ({ page, api, loggedIn }) => {
    const plan = await api.createDietPlan(loggedIn.token, { ...dietClient, days: 2 });
    await page.goto(`/diet/${plan.id}`);
  });

  test('meal can be edited', async ({ dietPlanDetailPage }) => {
    await dietPlanDetailPage.editMeal('Breakfast', 0, { name: 'Oat Pancakes', calories: 480 });
    await expect(dietPlanDetailPage.meal('Breakfast', 'Oat Pancakes')).toBeVisible();
    await expect(dietPlanDetailPage.slotCalories('Breakfast')).toHaveText('480');
  });

  test('marking a meal as eaten updates the day total', async ({ dietPlanDetailPage }) => {
    await expect(dietPlanDetailPage.daySummary).toContainText('0 kcal eaten');
    await dietPlanDetailPage.toggleEaten('Dinner');
    await expect(dietPlanDetailPage.meals('Dinner').first()).toHaveClass(/done/);
    await expect(dietPlanDetailPage.daySummary).not.toContainText('• 0 kcal eaten');

    await dietPlanDetailPage.toggleEaten('Dinner');
    await expect(dietPlanDetailPage.meals('Dinner').first()).not.toHaveClass(/done/);
  });

  test('meal can be deleted', async ({ dietPlanDetailPage }) => {
    await dietPlanDetailPage.deleteMeal('Lunch');
    await expect(dietPlanDetailPage.meals('Lunch')).toHaveCount(0);
    await expect(dietPlanDetailPage.slot('Lunch')).toContainText('No meal planned yet.');
  });

  test('a new day can be added with its own meal', async ({ dietPlanDetailPage }) => {
    await dietPlanDetailPage.addDayButton.click();
    await expect(dietPlanDetailPage.dayTab(3)).toBeVisible();
    await dietPlanDetailPage.addMeal('Breakfast', { ...sampleMeal, name: 'Day 3 Breakfast' });
    await expect(dietPlanDetailPage.meal('Breakfast', 'Day 3 Breakfast')).toBeVisible();
  });

  test('back link returns to the plan list', async ({ page, dietPlanDetailPage, dietPlansPage }) => {
    await dietPlanDetailPage.backLink.click();
    await expect(page).toHaveURL(/\/diet$/);
    await expect(dietPlansPage.planCard("Gabi's Weight Loss Plan")).toBeVisible();
  });
});

test.describe('Diet plans – delete', () => {
  test('plan can be deleted from the list', async ({ api, dietPlansPage, loggedIn }) => {
    await api.createDietPlan(loggedIn.token, { ...dietClient, title: 'Plan To Delete', days: 1 });

    await dietPlansPage.open();
    await expect(dietPlansPage.planCard('Plan To Delete')).toBeVisible();
    await dietPlansPage.deletePlan('Plan To Delete');
    await expect(dietPlansPage.planCard('Plan To Delete')).toHaveCount(0);
    await expect(dietPlansPage.emptyState).toBeVisible();
  });
});
