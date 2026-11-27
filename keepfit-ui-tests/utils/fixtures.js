/**
 * Custom Playwright fixtures.
 * Specs import { test, expect } from here and get ready-to-use page objects,
 * an API client and (optionally) a freshly registered, logged-in user.
 */
const base = require('@playwright/test');
const env = require('../config/env');
const { ApiClient } = require('./apiClient');
const { newUser, defaultProfile } = require('./testData');
const { LoginPage } = require('../pages/LoginPage');
const { DashboardPage } = require('../pages/DashboardPage');
const { ProfilePage } = require('../pages/ProfilePage');
const { DietPlansPage } = require('../pages/DietPlansPage');
const { DietPlanDetailPage } = require('../pages/DietPlanDetailPage');
const { StepsPage } = require('../pages/StepsPage');

const test = base.test.extend({
  api: async ({ playwright }, use) => {
    const ctx = await playwright.request.newContext({ baseURL: env.apiURL });
    await use(new ApiClient(ctx));
    await ctx.dispose();
  },

  // Page objects
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  dashboardPage: async ({ page }, use) => use(new DashboardPage(page)),
  profilePage: async ({ page }, use) => use(new ProfilePage(page)),
  dietPlansPage: async ({ page }, use) => use(new DietPlansPage(page)),
  dietPlanDetailPage: async ({ page }, use) => use(new DietPlanDetailPage(page)),
  stepsPage: async ({ page }, use) => use(new StepsPage(page)),

  /** A new registered user (created through the API). Has { username, password, token, ... } */
  user: async ({ api }, use) => {
    const user = newUser();
    const res = await api.register(user);
    await use({ ...user, token: res.access_token });
  },

  /** The same user with height/weight/age filled in, so calories can be calculated */
  userWithProfile: async ({ api, user }, use) => {
    await api.updateProfile(user.token, defaultProfile);
    await use({ ...user, profile: defaultProfile });
  },

  /** Browser already logged in as `user` */
  loggedIn: async ({ page, user }, use) => {
    await new LoginPage(page).loginWithToken(user.token);
    await use(user);
  },

  /** Browser already logged in as `userWithProfile` */
  loggedInWithProfile: async ({ page, userWithProfile }, use) => {
    await new LoginPage(page).loginWithToken(userWithProfile.token);
    await use(userWithProfile);
  },
});

module.exports = { test, expect: base.expect };
