/**
 * 02 – Profile: body details, BMI / BMR / TDEE and the public calorie calculator.
 */
const { test, expect } = require('../utils/fixtures');
const calc = require('../utils/calculations');
const { defaultProfile, isoDate } = require('../utils/testData');
const { expectValidationError } = require('../utils/validators');

test.describe('Profile – read and update', () => {
  test('a new user starts with default values and no metrics', async ({ api, user }) => {
    const res = await api.profile.getProfile();
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({
      username: user.username,
      is_guest: false,
      daily_step_goal: 10000,
      activity_level: 'light',
      bmi: null,
      bmr: null,
      tdee: null,
    });
  });

  test('saving the profile returns BMI, BMR and TDEE from the formulas', async ({ api }) => {
    const p = defaultProfile;
    const res = await api.profile.update(p);
    expect(res.status()).toBe(200);
    const body = await res.json();
    const bmr = calc.bmr(p.height_cm, p.weight_kg, p.age, p.sex);
    expect(body).toMatchObject({ height_cm: p.height_cm, weight_kg: p.weight_kg, age: p.age, sex: p.sex });
    expect(body.bmi).toBeCloseTo(calc.bmi(p.height_cm, p.weight_kg), 1);
    expect(body.bmi_category).toBe(calc.bmiCategory(body.bmi));
    expect(body.bmr).toBe(bmr);
    expect(body.tdee).toBe(calc.tdee(bmr, p.activity_level));
  });

  test('a partial update only changes the sent fields', async ({ profiledApi }) => {
    const res = await profiledApi.profile.update({ age: 40, height_cm: null });
    const body = await res.json();
    expect(body.age).toBe(40);
    expect(body.height_cm).toBe(defaultProfile.height_cm); // null is ignored
    expect(body.weight_kg).toBe(defaultProfile.weight_kg);
  });

  test('values out of range are rejected with 422', async ({ api }) => {
    await expectValidationError(await api.profile.update({ height_cm: 79 }), 'height_cm');
    await expectValidationError(await api.profile.update({ weight_kg: 351 }), 'weight_kg');
    await expectValidationError(await api.profile.update({ sex: 'other' }), 'sex');
    await expectValidationError(await api.profile.update({ daily_step_goal: 400 }), 'daily_step_goal');
  });

  test('changing the weight recalculates saved step calories', async ({ profiledApi }) => {
    await profiledApi.steps.log(isoDate(1), 10000);
    await profiledApi.profile.update({ weight_kg: 100 });
    const [entry] = await (await profiledApi.steps.list(7)).json();
    expect(entry.calories).toBe(calc.calories(10000, 100, defaultProfile.height_cm));
  });
});

test.describe('Profile – calorie calculator (/profile/metrics)', () => {
  test('is public and matches the formulas', async ({ profileService }) => {
    const input = { height_cm: 178, weight_kg: 85, age: 30, sex: 'male', activity_level: 'light', goal: 'lose' };
    const res = await profileService.metrics(input);
    expect(res.status()).toBe(200);
    const body = await res.json();
    const expected = calc.fullMetrics(input);
    expect(body.bmi).toBeCloseTo(expected.bmi, 1);
    expect({ ...body, bmi: 0 }).toEqual({ ...expected, bmi: 0 });
  });

  for (const goal of ['lose', 'maintain', 'gain']) {
    test(`goal "${goal}" changes the daily target as expected`, async ({ profileService }) => {
      const input = { height_cm: 170, weight_kg: 70, age: 40, sex: 'female', activity_level: 'moderate', goal };
      const body = await (await profileService.metrics(input)).json();
      expect(body.target_calories).toBe(calc.fullMetrics(input).target_calories);
      expect(body.meal_split.breakfast + body.meal_split.lunch + body.meal_split.dinner).toBeCloseTo(body.target_calories, -1);
    });
  }

  test('the target never goes below the safe minimum', async ({ profileService }) => {
    const small = { height_cm: 150, weight_kg: 45, age: 70, sex: 'female', activity_level: 'sedentary', goal: 'lose' };
    expect((await (await profileService.metrics(small)).json()).target_calories).toBe(1200);
    const man = { ...small, sex: 'male' };
    expect((await (await profileService.metrics(man)).json()).target_calories).toBe(1500);
  });

  test('an unknown goal is rejected with 422', async ({ profileService }) => {
    const res = await profileService.metrics({ height_cm: 170, weight_kg: 70, age: 30, sex: 'male', goal: 'weigh-loss' });
    await expectValidationError(res, 'goal');
  });
});
