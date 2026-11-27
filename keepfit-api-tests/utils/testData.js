/**
 * Test data builders. Every call returns fresh, unique data,
 * so tests never clash with each other or with earlier runs.
 */
const env = require('../config/env');

const uniqueId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function newUser(overrides = {}) {
  const id = uniqueId();
  return {
    username: `api_${id}`,
    email: `api_${id}@example.com`,
    password: env.defaultPassword,
    full_name: 'Avery Api',
    ...overrides,
  };
}

const defaultProfile = {
  full_name: 'Avery Api',
  height_cm: 180,
  weight_kg: 80,
  age: 35,
  sex: 'male',
  activity_level: 'moderate',
  daily_step_goal: 8000,
};

const dietPlan = (overrides = {}) => ({
  person_name: 'Mia',
  height_cm: 165,
  weight_kg: 68,
  age: 29,
  sex: 'female',
  activity_level: 'light',
  goal: 'lose',
  days: 7,
  ...overrides,
});

const meal = (overrides = {}) => ({
  day_number: 1,
  meal_type: 'lunch',
  name: 'Quinoa Power Bowl',
  items: 'Quinoa - 70 g\nChickpeas - 100 g\nAvocado - 1/2',
  calories: 540,
  protein_g: 22,
  carbs_g: 68,
  fat_g: 19,
  ...overrides,
});

/** Meals that contain meat or fish in the backend meal library (used for the vegetarian check). */
const NON_VEGETARIAN_MEALS = [
  'Grilled Chicken Salad',
  'Turkey Wrap',
  'Tuna Pasta Bowl',
  'Beef & Veggie Stir-Fry',
  'Baked Salmon & Vegetables',
  'Chicken & Sweet Potato',
  'Grilled Fish & Salad',
  'Turkey Meatballs & Bulgur',
];

/**
 * Date as YYYY-MM-DD, n days ago, in UTC.
 * The API decides "today" in its own time zone (Django TIME_ZONE = "UTC"), so tests use UTC too.
 */
function isoDate(daysAgo = 0) {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

module.exports = { uniqueId, newUser, defaultProfile, dietPlan, meal, NON_VEGETARIAN_MEALS, isoDate };
