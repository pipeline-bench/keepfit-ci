/**
 * 05 – Security: tokens, data isolation between users and a known issue in the guest upgrade.
 */
const { test, expect, servicesFor } = require('../utils/fixtures');
const env = require('../config/env');
const { newUser, dietPlan, isoDate } = require('../utils/testData');

const PROTECTED = [
  ['GET', 'me'],
  ['GET', 'profile'],
  ['GET', 'steps'],
  ['GET', 'stepsSummary'],
  ['GET', 'dietPlans'],
];

test.describe('Security – authentication', () => {
  for (const [method, name] of PROTECTED) {
    test(`${method} ${env.endpoints[name]} needs a token`, async ({ request }) => {
      const res = await request.fetch(env.endpoints[name], { method });
      expect(res.status()).toBe(401);
      expect((await res.json()).detail).toBe('Not authenticated. Please log in or continue as guest.');
    });
  }

  test('an invalid or broken token is rejected', async ({ authService }) => {
    expect((await authService.as('not-a-jwt').me()).status()).toBe(401);
    expect((await authService.as('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.wrong-signature').me()).status()).toBe(401);
  });
});

test.describe('Security – data isolation', () => {
  test("a user cannot read, change or delete another user's diet plan", async ({ api, request, authService }) => {
    const plan = await api.diet.createAndGet(dietPlan());
    const other = servicesFor(request, (await authService.registerAndGetToken(newUser())).token);

    expect((await other.diet.read(plan.id)).status()).toBe(404);
    expect((await other.diet.update(plan.id, { title: 'Hacked' })).status()).toBe(404);
    expect((await other.diet.remove(plan.id)).status()).toBe(404);
    expect(await (await other.diet.list()).json()).toHaveLength(0);

    expect((await (await api.diet.read(plan.id)).json()).title).toBe(plan.title); // unchanged
  });

  test("a user cannot delete another user's step entry", async ({ api, request, authService }) => {
    const entry = await (await api.steps.log(isoDate(0), 7000)).json();
    const other = servicesFor(request, (await authService.registerAndGetToken(newUser())).token);

    expect((await other.steps.remove(entry.id)).status()).toBe(404);
    expect(await (await api.steps.list(7)).json()).toHaveLength(1); // still there
  });
});

test.describe('Security – known issue', () => {
  test('guest upgrade should reject an email that is already registered', async ({ authService, user }) => {
    test.info().annotations.push({
      type: 'Known issue',
      description:
        'POST /api/auth/upgrade does not check if the email is already used (POST /api/auth/register does). ' +
        'Two accounts can then share one email, and logging in with that email opens the older account.',
    });
    test.fail(); // expected to fail until the API is fixed; it will turn red as a reminder once it passes

    const guest = await (await authService.guest()).json();
    const res = await authService.as(guest.access_token).upgrade(newUser({ email: user.email }));

    // Expected: the same 400 error as /auth/register. Actual: 200 OK.
    expect(res.status()).toBe(400);
  });
});
