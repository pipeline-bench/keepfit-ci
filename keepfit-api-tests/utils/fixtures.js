/**
 * Custom Playwright fixtures.
 *  - authService, profileService, stepsService, dietService: services without a token
 *  - user:    a new registered user for every test ({ username, email, password, id, token })
 *  - api:     all services, logged in as `user`
 *  - profiledApi: like `api`, but the user's profile (height, weight, age, ...) is already saved
 */
const base = require('@playwright/test');
const { AuthService } = require('../services/AuthService');
const { ProfileService } = require('../services/ProfileService');
const { StepsService } = require('../services/StepsService');
const { DietPlanService } = require('../services/DietPlanService');
const { newUser, defaultProfile } = require('./testData');

const servicesFor = (request, token) => ({
  auth: new AuthService(request, token),
  profile: new ProfileService(request, token),
  steps: new StepsService(request, token),
  diet: new DietPlanService(request, token),
});

const test = base.test.extend({
  authService: async ({ request }, use) => use(new AuthService(request)),
  profileService: async ({ request }, use) => use(new ProfileService(request)),
  stepsService: async ({ request }, use) => use(new StepsService(request)),
  dietService: async ({ request }, use) => use(new DietPlanService(request)),

  user: async ({ authService }, use) => {
    await use(await authService.registerAndGetToken(newUser()));
  },

  api: async ({ request, user }, use) => {
    await use(servicesFor(request, user.token));
  },

  profiledApi: async ({ request, user }, use) => {
    const services = servicesFor(request, user.token);
    const res = await services.profile.update(defaultProfile);
    if (!res.ok()) throw new Error(`Profile setup failed: ${res.status()}`);
    await use(services);
  },
});

module.exports = { test, expect: base.expect, servicesFor };
