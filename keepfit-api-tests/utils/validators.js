/**
 * Small response checks shared by the specs.
 */
const { expect } = require('@playwright/test');

/**
 * Checks that an object has every key with the expected type.
 * Types: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'number|null' | ...
 */
function expectShape(obj, shape) {
  for (const [key, type] of Object.entries(shape)) {
    expect(obj, `missing field "${key}"`).toHaveProperty(key);
    const value = obj[key];
    const actual = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
    expect(type.split('|'), `field "${key}" should be ${type} but is ${actual}`).toContain(actual);
  }
}

/** FastAPI validation error (422): the body names the field that failed. */
async function expectValidationError(res, field) {
  expect(res.status(), await res.text()).toBe(422);
  const body = await res.json();
  expect(Array.isArray(body.detail)).toBe(true);
  const fields = body.detail.map((d) => d.loc[d.loc.length - 1]);
  expect(fields).toContain(field);
}

/** Error with a plain message: { "detail": "..." } */
async function expectError(res, status, message) {
  expect(res.status(), await res.text()).toBe(status);
  const body = await res.json();
  if (message) expect(body.detail).toBe(message);
}

const userShape = { id: 'number', username: 'string', email: 'string', full_name: 'string', is_guest: 'boolean' };
const stepShape = { id: 'number', date: 'string', steps: 'number', distance_km: 'number', calories: 'number', note: 'string' };
const mealShape = {
  id: 'number', day_number: 'number', meal_type: 'string', name: 'string', items: 'string',
  calories: 'number', protein_g: 'number', carbs_g: 'number', fat_g: 'number', completed: 'boolean',
};

module.exports = { expectShape, expectValidationError, expectError, userShape, stepShape, mealShape };
