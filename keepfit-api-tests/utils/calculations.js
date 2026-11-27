/**
 * Expected values, using the same formulas as the Keep Fit backend
 * (backend/api/services/calculations.py). Tests compare API responses with these.
 */
const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, extra: 1.9 };
const GOAL_ADJ = { lose: -500, maintain: 0, gain: 400 };
const MEAL_SPLIT = { breakfast: 0.3, lunch: 0.4, dinner: 0.3 };
const MACRO_SPLIT = { lose: [0.3, 0.4, 0.3], maintain: [0.25, 0.45, 0.3], gain: [0.25, 0.5, 0.25] };

/**
 * Python-style round(x, digits).
 * Python rounds the exact binary value of the number, and a true tie (exactly .5) goes to the even digit.
 * Example: 7.055 is stored as 7.05499999... so Python gives 7.05, while a simple Math.round gives 7.06.
 * toFixed(100) returns the exact decimal value of the number, so we round that string the Python way.
 */
function pyRound(x, digits = 0) {
  if (!Number.isFinite(x)) return x;
  const neg = x < 0;
  const [intPart, frac] = Math.abs(x).toFixed(100).split('.');
  const kept = BigInt(intPart + frac.slice(0, digits));
  const rest = frac.slice(digits);
  let roundUp = false;
  if (rest[0] > '5') roundUp = true;
  else if (rest[0] === '5') {
    const exactTie = /^0*$/.test(rest.slice(1));
    roundUp = exactTie ? kept % 2n === 1n : true;
  }
  const value = Number(kept + (roundUp ? 1n : 0n)) / 10 ** digits;
  return neg ? -value : value;
}

const strideM = (heightCm) => ((heightCm || 170) * 0.415) / 100;

const distanceKm = (steps, heightCm) => pyRound((steps * strideM(heightCm)) / 1000, 2);

const calories = (steps, weightKg, heightCm) =>
  pyRound(((steps * strideM(heightCm)) / 1000) * (weightKg || 70) * 0.57, 1);

const bmi = (h, w) => pyRound(w / (h / 100) ** 2, 1);

const bmiCategory = (v) => (v < 18.5 ? 'Underweight' : v < 25 ? 'Normal weight' : v < 30 ? 'Overweight' : 'Obese');

const bmr = (h, w, age, sex) => pyRound(10 * w + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161));

const tdee = (bmrValue, activity) => pyRound(bmrValue * (ACTIVITY[activity] || 1.375));

const targetCalories = (tdeeValue, goal, sex) =>
  Math.max(pyRound((tdeeValue + (GOAL_ADJ[goal] || 0)) / 10) * 10, sex === 'male' ? 1500 : 1200);

function macroTargets(kcal, goal) {
  const [p, c, f] = MACRO_SPLIT[goal] || MACRO_SPLIT.maintain;
  return { protein_g: pyRound((kcal * p) / 4), carbs_g: pyRound((kcal * c) / 4), fat_g: pyRound((kcal * f) / 9) };
}

const mealSplit = (kcal) =>
  Object.fromEntries(Object.entries(MEAL_SPLIT).map(([k, v]) => [k, pyRound(kcal * v)]));

/** Same result as POST /api/profile/metrics */
function fullMetrics({ height_cm, weight_kg, age, sex, activity_level = 'light', goal = 'maintain' }) {
  const b = bmi(height_cm, weight_kg);
  const r = bmr(height_cm, weight_kg, age, sex);
  const t = tdee(r, activity_level);
  const target = targetCalories(t, goal, sex);
  return {
    bmi: b,
    bmi_category: bmiCategory(b),
    bmr: r,
    tdee: t,
    target_calories: target,
    macro_targets: macroTargets(target, goal),
    meal_split: mealSplit(target),
  };
}

module.exports = {
  MEAL_SPLIT,
  pyRound,
  distanceKm,
  calories,
  bmi,
  bmiCategory,
  bmr,
  tdee,
  targetCalories,
  macroTargets,
  mealSplit,
  fullMetrics,
};
