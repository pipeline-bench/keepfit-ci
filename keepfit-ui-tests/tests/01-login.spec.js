/**
 * 01 – Authentication: guest access, sign up, sign in and sign out.
 */
const { test, expect } = require('../utils/fixtures');
const { newUser } = require('../utils/testData');

test.describe('Login – guest access', () => {
  test('user can continue as guest and sees the guest banner', async ({ page, loginPage, dashboardPage }) => {
    await loginPage.open();
    await loginPage.continueAsGuest();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(dashboardPage.heading).toContainText('there');
    await expect(dashboardPage.guestBanner).toContainText('You are using Keep Fit as a guest');
    await expect(dashboardPage.userType).toHaveText('Guest session');
  });

  test('guest can exit guest mode', async ({ page, loginPage, dashboardPage }) => {
    await loginPage.open();
    await loginPage.continueAsGuest();
    await expect(page).toHaveURL(/\/dashboard$/);

    await dashboardPage.logout();
    await expect(page).toHaveURL(/\/$/);
    await expect(loginPage.guestButton).toBeVisible();
    expect(await loginPage.getToken()).toBeNull();
  });
});

test.describe('Login – sign up', () => {
  test('new user can create an account', async ({ page, loginPage, dashboardPage }) => {
    const user = newUser({ full_name: 'Robin Walker' });
    await loginPage.open();
    await loginPage.signUp(user);

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(dashboardPage.heading).toContainText('Robin');
    await expect(dashboardPage.userName).toHaveText('Robin Walker');
    await expect(dashboardPage.userType).toHaveText('Member');
    await expect(dashboardPage.guestBanner).toBeHidden();
  });

  test('an email address can be used as the username', async ({ page, loginPage }) => {
    const user = newUser();
    await loginPage.open();
    await loginPage.signUp({ ...user, username: user.email });
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('sign up with an existing username shows an error', async ({ page, loginPage, user }) => {
    await loginPage.open();
    await loginPage.signUp(newUser({ username: user.username, email: '' }));

    await expect(loginPage.formError).toHaveText('This username is already taken.');
    await expect(page).toHaveURL(/\/$/);
  });

  test('username with spaces is rejected', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.signUp(newUser({ username: 'bad name', email: '' }));
    await expect(loginPage.formError).toContainText('Username may contain only letters, numbers');
  });
});

test.describe('Login – sign in', () => {
  test('registered user can log in with username', async ({ page, loginPage, dashboardPage, user }) => {
    await loginPage.open();
    await loginPage.login(user.username, user.password);

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(dashboardPage.userName).toHaveText(user.full_name);
    expect(await loginPage.getToken()).toBeTruthy();
  });

  test('registered user can log in with email', async ({ page, loginPage, user }) => {
    await loginPage.open();
    await loginPage.login(user.email, user.password);
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('wrong password shows an error and stays on the login page', async ({ page, loginPage, user }) => {
    await loginPage.open();
    await loginPage.login(user.username, 'WrongPass99');

    await expect(loginPage.formError).toHaveText('Invalid username/email or password.');
    await expect(page).toHaveURL(/\/$/);
  });

  test('login stays active after reloading the page', async ({ page, loginPage, dashboardPage, user }) => {
    await loginPage.open();
    await loginPage.login(user.username, user.password);
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(dashboardPage.userName).toHaveText(user.full_name);
  });
});

test.describe('Login – sign out', () => {
  test('member can log out and protected pages are closed again', async ({ page, loginPage, dashboardPage, user }) => {
    await loginPage.open();
    await loginPage.login(user.username, user.password);
    await expect(page).toHaveURL(/\/dashboard$/);

    await dashboardPage.logout();
    await expect(page).toHaveURL(/\/$/);
    expect(await loginPage.getToken()).toBeNull();

    await dashboardPage.open();
    await expect(page).toHaveURL(/\/$/);
  });
});
