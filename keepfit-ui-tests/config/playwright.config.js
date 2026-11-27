// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const env = require('./env');

/**
 * Keep Fit UI tests – Playwright configuration.
 * Run from the project root:  npm test
 * The Keep Fit app must be running first (bash start.sh in the keepfit folder).
 */
module.exports = defineConfig({
  testDir: '../tests',
  outputDir: '../test-results',
  globalSetup: require.resolve('../utils/globalSetup.js'),

  // The app uses one SQLite database, so run tests one by one for stable results.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },

  reporter: [
    ['list'],
    ['html', { outputFolder: '../reports/html-report', open: 'never' }],
  ],

  use: {
    baseURL: env.baseURL,
    viewport: { width: 1440, height: 900 }, // desktop layout: sidebar is always visible
    locale: 'en-US',
    timezoneId: 'Europe/Istanbul',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    // Enable more browsers after installing them (npx playwright install firefox webkit):
    // { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } } },
    // { name: 'webkit',  use: { ...devices['Desktop Safari'],  viewport: { width: 1440, height: 900 } } },
  ],
});
