/**
 * 01 – Auth: register, login, guest access, guest upgrade and the current user.
 */
const { test, expect } = require('../utils/fixtures');
const { newUser } = require('../utils/testData');
const { expectShape, expectValidationError, expectError, userShape } = require('../utils/validators');

test.describe('Auth – register', () => {
  test('new user gets a token and a member account', async ({ authService }) => {
    const data = newUser();
    const res = await authService.register(data);
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.token_type).toBe('bearer');
    expect(body.access_token.split('.')).toHaveLength(3); // JWT: header.payload.signature
    expectShape(body.user, userShape);
    expect(body.user).toMatchObject({ username: data.username, email: data.email, full_name: data.full_name, is_guest: false });
  });

  test('an email address can be used as the username', async ({ authService }) => {
    const data = newUser();
    const res = await authService.register({ ...data, username: data.email });
    expect(res.status()).toBe(201);
    expect((await res.json()).user.username).toBe(data.email);
  });

  test('a taken username is rejected, also with different letter case', async ({ authService, user }) => {
    const res = await authService.register(newUser({ username: user.username.toUpperCase() }));
    await expectError(res, 400, 'This username is already taken.');
  });

  test('a registered email is rejected', async ({ authService, user }) => {
    const res = await authService.register(newUser({ email: user.email }));
    await expectError(res, 400, 'An account with this email already exists. Please log in.');
  });

  test('invalid input is rejected with 422 and the field name', async ({ authService }) => {
    await expectValidationError(await authService.register(newUser({ username: 'has space' })), 'username');
    await expectValidationError(await authService.register(newUser({ username: 'ab' })), 'username');
    await expectValidationError(await authService.register(newUser({ password: '12345' })), 'password');
    await expectValidationError(await authService.register(newUser({ email: 'not-an-email' })), 'email');
  });
});

test.describe('Auth – login', () => {
  test('registered user can log in with username or email', async ({ authService, user }) => {
    for (const name of [user.username, user.email, user.username.toUpperCase()]) {
      const res = await authService.login(name, user.password);
      expect(res.status(), `login as ${name}`).toBe(200);
      expect((await res.json()).user.username).toBe(user.username);
    }
  });

  test('wrong password and unknown user return 401', async ({ authService, user }) => {
    const message = 'Invalid username/email or password.';
    await expectError(await authService.login(user.username, 'Wrong-pass-1'), 401, message);
    await expectError(await authService.login('nobody_' + user.username, user.password), 401, message);
  });

  test('the token works for /auth/me', async ({ authService, user }) => {
    const res = await authService.as(user.token).me();
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ id: user.id, username: user.username, is_guest: false });
  });
});

test.describe('Auth – guest access', () => {
  test('guest account is created without any input', async ({ authService }) => {
    const res = await authService.guest();
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.user).toMatchObject({ username: 'Guest', is_guest: true });
    const me = await authService.as(body.access_token).me();
    expect((await me.json()).is_guest).toBe(true);
  });

  test('guest can upgrade to a member and keep the account', async ({ authService }) => {
    const guest = await (await authService.guest()).json();
    const data = newUser();
    const res = await authService.as(guest.access_token).upgrade(data);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.user).toMatchObject({ id: guest.user.id, username: data.username, is_guest: false });

    const login = await authService.login(data.username, data.password);
    expect(login.status()).toBe(200);
  });

  test('a member cannot use the guest upgrade', async ({ authService, user }) => {
    const res = await authService.as(user.token).upgrade(newUser());
    await expectError(res, 400, 'This account is already registered.');
  });
});
