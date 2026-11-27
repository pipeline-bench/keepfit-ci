/**
 * Expected values, using the same formulas as the Keep Fit backend
 * (backend/api/services/calculations.py). Tests compare the UI against these.
 */
const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, extra: 1.9 };
const GOAL_ADJ = { lose: -500, maintain: 0, gain: 400 };
const MEAL_SPLIT = { breakfast: 0.3, lunch: 0.4, dinner: 0.3 };

/** Python-style round(): halves go to the nearest even number (190.5 -> 190, 191.5 -> 192) */
function pyRound(x, digits = 0) {
  const f = 10 ** digits;
  const v = x * f;
  const r = Math.round(v);
  const isHalf = Math.abs(Math.abs(v - Math.trunc(v)) - 0.5) < 1e-9;
  return (isHalf ? (r % 2 === 0 ? r : r - 1) : r) / f;
}

const strideM = (heightCm = 170) => (heightCm * 0.415) / 100;

const stepsToDistanceKm = (steps, heightCm) => (steps * strideM(heightCm)) / 1000;

const stepsToCalories = (steps, weightKg = 70, heightCm = 170) =>
  stepsToDistanceKm(steps, heightCm) * weightKg * 0.57;

const bmi = (h, w) => w / (h / 100) ** 2;

const bmiCategory = (value) =>
  value < 18.5 ? 'Underweight' : value < 25 ? 'Normal weight' : value < 30 ? 'Overweight' : 'Obese';

const bmr = (h, w, age, sex) => 10 * w + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161);

const tdee = (bmrValue, activity) => bmrValue * (ACTIVITY[activity] || 1.375);

function targetCalories({ height_cm, weight_kg, age, sex, activity_level, goal }) {
  // Same steps and rounding as the backend (Python round = round half to even)
  const t = pyRound(tdee(pyRound(bmr(height_cm, weight_kg, age, sex)), activity_level));
  const target = t + (GOAL_ADJ[goal] || 0);
  const floor = sex === 'male' ? 1500 : 1200;
  return Math.max(pyRound(target / 10) * 10, floor);
}

/** "2,320 kcal" -> 2320 */
const toNumber = (text) => Number(String(text).replace(/[^0-9.\-]/g, ''));

/** Same format as the UI: 8500 -> "8,500" */
const fmt = (n, digits = 0) =>
  Number(n).toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

module.exports = {
  MEAL_SPLIT,
  pyRound,
  stepsToDistanceKm,
  stepsToCalories,
  bmi,
  bmiCategory,
  bmr,
  tdee,
  targetCalories,
  toNumber,
  fmt,
};
