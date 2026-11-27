/** /api/auth – register, login, guest access, guest upgrade, current user. */
const { BaseService } = require('./BaseService');

class AuthService extends BaseService {
  register(user) {
    return this.post(this.path('register'), user);
  }

  login(username, password) {
    return this.post(this.path('login'), { username, password });
  }

  guest() {
    return this.post(this.path('guest'));
  }

  /** Turns the current guest (this.token) into a full account. */
  upgrade(user) {
    return this.post(this.path('upgrade'), user);
  }

  me() {
    return this.get(this.path('me'));
  }

  /** Registers a user and returns { ...user, id, token }. Throws on failure. */
  async registerAndGetToken(user) {
    const res = await this.register(user);
    if (res.status() !== 201) throw new Error(`Register failed: ${res.status()} ${await res.text()}`);
    const body = await res.json();
    return { ...user, id: body.user.id, token: body.access_token };
  }
}

module.exports = { AuthService };
