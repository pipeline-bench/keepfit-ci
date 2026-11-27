/**
 * 00 – Smoke tests: is the app up and does the start page work?
 * Run these first; if they fail, the other suites will fail too.
 */
const { test, expect } = require('../utils/fixtures');
const env = require('../config/env');

test.describe('Smoke – app is up', () => {
  test('API health endpoint returns ok', async ({ api }) => {
    const health = await api.health();
    expect(health).toEqual({ status: 'ok', app: 'Keep Fit' });
  });

  test('landing page loads with title, hero and login form', async ({ page, loginPage }) => {
    await loginPage.open();
    await expect(page).toHaveTitle('Keep Fit');
    await expect(loginPage.heroTitle).toContainText('Keep fit.');
    await expect(loginPage.formTitle).toHaveText('Welcome back');
    await expect(loginPage.usernameInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.guestButton).toBeVisible();
  });

  test('landing page shows the three feature highlights', async ({ page, loginPage }) => {
    await loginPage.open();
    for (const feature of ['Track daily steps', 'See calories burned', 'Personal diet plans']) {
      await expect(page.getByRole('heading', { name: feature })).toBeVisible();
    }
  });

  test('protected pages redirect to the landing page when logged out', async ({ page }) => {
    for (const key of ['dashboard', 'steps', 'dietPlans', 'profile']) {
      await page.goto(env.pages[key]);
      await expect(page).toHaveURL(/\/$/);
    }
  });

  test('landing page loads without JavaScript errors', async ({ page, loginPage }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await loginPage.open();
    await expect(loginPage.formTitle).toBeVisible();
    expect(errors).toEqual([]);
  });
});
