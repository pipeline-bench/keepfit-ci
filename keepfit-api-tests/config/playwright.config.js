// @ts-check
const { defineConfig } = require('@playwright/test');
const env = require('./env');

/**
 * Keep Fit API tests – Playwright configuration.
 * Run from the project root:  npm test
 * The Keep Fit app must be running first (bash start.sh in the keepfit folder).
 * API tests use Playwright's request context, so no browser is needed.
 */
module.exports = defineConfig({
  testDir: '../tests',
  outputDir: '../test-results',
  globalSetup: require.resolve('../utils/globalSetup.js'),

  // The app uses one SQLite database, so run tests one by one for stable results.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },

  reporter: [
    ['list'],
    ['html', { outputFolder: '../reports/html-report', open: 'never' }],
  ],

  use: {
    baseURL: env.apiURL,
    extraHTTPHeaders: { Accept: 'application/json' },
  },

  projects: [{ name: 'api' }],
});
