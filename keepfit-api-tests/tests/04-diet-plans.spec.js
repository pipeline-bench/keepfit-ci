/**
 * 04 – Diet plans: programs with breakfast / lunch / dinner, meals and plan limits.
 */
const { test, expect } = require('../utils/fixtures');
const calc = require('../utils/calculations');
const { dietPlan, meal, NON_VEGETARIAN_MEALS } = require('../utils/testData');
const { expectShape, expectValidationError, expectError, mealShape } = require('../utils/validators');

test.describe('Diet plans – create', () => {
  test('an auto plan has breakfast, lunch and dinner for every day', async ({ api }) => {
    const input = dietPlan({ days: 7 });
    const res = await api.diet.create(input);
    expect(res.status()).toBe(201);
    const plan = await res.json();

    expect(plan.days).toBe(7);
    expect(plan.meals).toHaveLength(21);
    for (let day = 1; day <= 7; day++) {
      const types = plan.meals.filter((m) => m.day_number === day).map((m) => m.meal_type);
      expect(types, `day ${day}`).toEqual(['breakfast', 'lunch', 'dinner']);
    }
    plan.meals.forEach((m) => expectShape(m, mealShape));
  });

  test('plan targets match the formulas and the 30/40/30 meal split', async ({ api }) => {
    const input = dietPlan();
    const plan = await api.diet.createAndGet(input);
    const expected = calc.fullMetrics(input);
    expect(plan.bmi).toBeCloseTo(expected.bmi, 1);
    expect(plan).toMatchObject({
      bmr: expected.bmr,
      tdee: expected.tdee,
      target_calories: expected.target_calories,
      macro_targets: expected.macro_targets,
      meal_split: expected.meal_split,
    });
    // every generated meal is close to its share of the daily target (portions are scaled in 10% steps)
    for (const m of plan.meals) {
      expect(Math.abs(m.calories - plan.meal_split[m.meal_type]), `${m.name} day ${m.day_number}`).toBeLessThanOrEqual(35);
    }
  });

  test('the title is built from the person name and the goal', async ({ api }) => {
    const plan = await api.diet.createAndGet(dietPlan({ person_name: 'Mia', goal: 'gain' }));
    expect(plan.title).toBe("Mia's Weight Gain Plan");
  });

  test('a manual plan starts without meals', async ({ api }) => {
    const plan = await api.diet.createAndGet(dietPlan({ mode: 'manual', days: 3 }));
    expect(plan.meals).toHaveLength(0);
    expect(plan.days).toBe(3);
  });

  test('a vegetarian plan has no meat or fish meals', async ({ api }) => {
    const plan = await api.diet.createAndGet(dietPlan({ vegetarian: true, days: 7 }));
    for (const m of plan.meals) expect(NON_VEGETARIAN_MEALS).not.toContain(m.name);
  });

  test('plans can be 1 to 21 days long', async ({ api }) => {
    expect((await api.diet.createAndGet(dietPlan({ days: 21 }))).meals).toHaveLength(63);
    await expectValidationError(await api.diet.create(dietPlan({ days: 22 })), 'days');
    await expectValidationError(await api.diet.create(dietPlan({ days: 0 })), 'days');
  });

  test('invalid body values and goals are rejected with 422', async ({ api }) => {
    await expectValidationError(await api.diet.create(dietPlan({ goal: 'weigh-loss' })), 'goal');
    await expectValidationError(await api.diet.create(dietPlan({ height_cm: 300 })), 'height_cm');
    await expectValidationError(await api.diet.create(dietPlan({ sex: 'x' })), 'sex');
  });
});

test.describe('Diet plans – read, update and delete', () => {
  test('the list shows each plan with its meal count', async ({ api }) => {
    const plan = await api.diet.createAndGet(dietPlan({ days: 2 }));
    const list = await (await api.diet.list()).json();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: plan.id, title: plan.title, days: 2, meal_count: 6 });
  });

  test('title and notes can be changed', async ({ api }) => {
    const plan = await api.diet.createAndGet(dietPlan());
    const res = await api.diet.update(plan.id, { title: 'Summer Plan', notes: 'Drink 2 L water' });
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ id: plan.id, title: 'Summer Plan', notes: 'Drink 2 L water' });
  });

  test('a deleted plan is gone', async ({ api }) => {
    const plan = await api.diet.createAndGet(dietPlan());
    expect((await api.diet.remove(plan.id)).status()).toBe(204);
    await expectError(await api.diet.read(plan.id), 404, 'Diet plan not found.');
  });
});

test.describe('Diet plans – meals', () => {
  test('a meal can be added, edited, marked as eaten and deleted', async ({ api }) => {
    const plan = await api.diet.createAndGet(dietPlan({ mode: 'manual', days: 1 }));

    const added = await api.diet.addMeal(plan.id, meal());
    expect(added.status()).toBe(201);
    const m = await added.json();
    expect(m).toMatchObject({ ...meal(), completed: false });

    const edited = await (await api.diet.updateMeal(plan.id, m.id, { calories: 600, completed: true })).json();
    expect(edited).toMatchObject({ id: m.id, calories: 600, completed: true, name: meal().name });

    expect((await api.diet.removeMeal(plan.id, m.id)).status()).toBe(204);
    await expectError(await api.diet.removeMeal(plan.id, m.id), 404, 'Meal not found.');
  });

  test('adding a meal after the last day extends the plan', async ({ api }) => {
    const plan = await api.diet.createAndGet(dietPlan({ mode: 'manual', days: 2 }));
    await api.diet.addMeal(plan.id, meal({ day_number: 4 }));
    expect((await (await api.diet.read(plan.id)).json()).days).toBe(4);
  });

  test('invalid meal values are rejected with 422', async ({ api }) => {
    const plan = await api.diet.createAndGet(dietPlan({ mode: 'manual', days: 1 }));
    await expectValidationError(await api.diet.addMeal(plan.id, meal({ meal_type: 'snack' })), 'meal_type');
    await expectValidationError(await api.diet.addMeal(plan.id, meal({ calories: -5 })), 'calories');
    await expectValidationError(await api.diet.addMeal(plan.id, meal({ name: '' })), 'name');
  });
});
