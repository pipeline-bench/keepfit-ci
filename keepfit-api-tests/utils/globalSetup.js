/**
 * Runs once before all tests: checks that the Keep Fit API is up,
 * so the suite fails fast with a clear message instead of many errors.
 */
const { request } = require('@playwright/test');
const env = require('../config/env');

module.exports = async () => {
  const ctx = await request.newContext();
  const url = env.apiURL + env.endpoints.health;
  let ok = false;
  try {
    ok = (await ctx.get(url, { timeout: 5000 })).ok();
  } catch {
    ok = false;
  } finally {
    await ctx.dispose();
  }
  if (!ok) {
    throw new Error(
      `Keep Fit API is not reachable at ${url}.\n` +
        'Start the Keep Fit app first:  cd ~/Desktop/keepfit && bash start.sh'
    );
  }
};
