/**
 * Runs once before all tests: checks that the Keep Fit app is up,
 * so the suite fails fast with a clear message instead of many timeouts.
 */
const { request } = require('@playwright/test');
const env = require('../config/env');

module.exports = async () => {
  const ctx = await request.newContext();
  const checks = [
    { name: 'API (FastAPI)', url: env.apiURL + env.api.health },
    { name: 'Web app (React)', url: env.baseURL },
  ];
  try {
    for (const c of checks) {
      let ok = false;
      try {
        ok = (await ctx.get(c.url, { timeout: 5000 })).ok();
      } catch {
        ok = false;
      }
      if (!ok) {
        throw new Error(
          `${c.name} is not reachable at ${c.url}.\n` +
            'Start the Keep Fit app first:  cd ~/Desktop/keepfit && bash start.sh'
        );
      }
    }
  } finally {
    await ctx.dispose();
  }
};
