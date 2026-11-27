/**
 * Test data builders. Every call returns fresh, unique data,
 * so tests never clash with each other or with earlier runs.
 */
const env = require('../config/env');

const uniqueId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function newUser(overrides = {}) {
  const id = uniqueId();
  return {
    username: `qa_${id}`,
    email: `qa_${id}@example.com`,
    password: env.defaultPassword,
    full_name: 'Quinn Tester',
    ...overrides,
  };
}

const defaultProfile = {
  full_name: 'Quinn Tester',
  height_cm: 177,
  weight_kg: 85,
  age: 30,
  sex: 'male',
  activity_level: 'light',
  daily_step_goal: 10000,
};

const dietClient = {
  person_name: 'Gabi',
  height_cm: 175,
  weight_kg: 80,
  age: 30,
  sex: 'male',
  activity_level: 'light',
  goal: 'lose',
  days: 7,
};

const sampleMeal = {
  name: 'Grilled Salmon Bowl',
  items: 'Salmon - 150 g\nBrown rice - 70 g\nBroccoli - 120 g',
  calories: 560,
  protein_g: 38,
  carbs_g: 55,
  fat_g: 18,
};

/** Date as YYYY-MM-DD in the browser's local time (n days ago). */
function isoDate(daysAgo = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

module.exports = { uniqueId, newUser, defaultProfile, dietClient, sampleMeal, isoDate };
