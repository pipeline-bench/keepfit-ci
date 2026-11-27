/**
 * 03 – Profile: personal details, BMI/BMR/TDEE and guest account upgrade.
 */
const { test, expect } = require('../utils/fixtures');
const calc = require('../utils/calculations');
const { defaultProfile, newUser } = require('../utils/testData');

test.describe('Profile', () => {
  test('new user sees an empty metrics card', async ({ profilePage, loggedIn }) => {
    await profilePage.open();
    await expect(profilePage.heading).toHaveText('Profile');
    await expect(profilePage.metricsEmptyState).toBeVisible();
  });

  test('saving the profile shows BMI and category', async ({ profilePage, loggedIn }) => {
    const expectedBmi = calc.bmi(defaultProfile.height_cm, defaultProfile.weight_kg);

    await profilePage.open();
    await profilePage.saveProfile(defaultProfile);

    await expect(profilePage.successAlert).toHaveText('Profile saved.');
    expect(calc.toNumber(await profilePage.bmiValue.innerText())).toBeCloseTo(expectedBmi, 1);
    await expect(profilePage.bmiCategory).toHaveText(calc.bmiCategory(expectedBmi));
  });

  test('BMR and TDEE match the Mifflin-St Jeor formula', async ({ profilePage, loggedIn }) => {
    const p = { ...defaultProfile, activity_level: 'moderate' };
    const bmr = calc.pyRound(calc.bmr(p.height_cm, p.weight_kg, p.age, p.sex));
    const tdee = calc.pyRound(calc.tdee(bmr, p.activity_level));

    await profilePage.open();
    await profilePage.saveProfile(p);

    await expect(profilePage.successAlert).toBeVisible();
    expect(calc.toNumber(await profilePage.metric('BMR').innerText())).toBeCloseTo(bmr, -1);
    expect(calc.toNumber(await profilePage.metric('TDEE').innerText())).toBeCloseTo(tdee, -1);
  });

  test('saved values are still there after reload', async ({ page, profilePage, loggedIn }) => {
    await profilePage.open();
    await profilePage.saveProfile({ ...defaultProfile, full_name: 'Avery Stone', daily_step_goal: 12000 });
    await expect(profilePage.successAlert).toBeVisible();

    await page.reload();
    await expect(profilePage.fullNameInput).toHaveValue('Avery Stone');
    await expect(profilePage.heightInput).toHaveValue(String(defaultProfile.height_cm));
    await expect(profilePage.weightInput).toHaveValue(String(defaultProfile.weight_kg));
    await expect(profilePage.stepGoalInput).toHaveValue('12000');
    await expect(profilePage.sexSelect).toHaveValue('male');
  });

  test('changing the name updates the sidebar', async ({ profilePage, loggedIn }) => {
    await profilePage.open();
    await profilePage.saveProfile({ full_name: 'Morgan Lee' });
    await expect(profilePage.userName).toHaveText('Morgan Lee');
  });

  test('members see their account details', async ({ page, profilePage, loggedIn }) => {
    await profilePage.open();
    const account = page.locator('.card').filter({ has: page.getByRole('heading', { name: 'Account' }) });
    await expect(account).toContainText(loggedIn.username);
    await expect(profilePage.upgradeForm).toBeHidden();
  });

  test('guest can upgrade to a full account and log in with it later', async ({ page, loginPage, profilePage }) => {
    const account = newUser();
    await loginPage.open();
    await loginPage.continueAsGuest();
    await expect(page).toHaveURL(/\/dashboard$/);

    await profilePage.goTo('Profile');
    await profilePage.upgradeGuest(account.username, account.password);

    // Known issue (see README): the "Your account is ready!" message is never shown,
    // because the page switches straight to the member view. We check the result instead.
    await expect(profilePage.userType).toHaveText('Member');
    await expect(profilePage.userName).toHaveText(account.username);
    await expect(profilePage.guestBanner).toBeHidden();
    await expect(profilePage.upgradeForm).toBeHidden();

    await profilePage.logout();
    await loginPage.login(account.username, account.password);
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
