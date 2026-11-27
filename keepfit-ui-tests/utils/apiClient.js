/**
 * Thin wrapper around the Keep Fit REST API.
 * Used to create test data quickly (users, profiles, steps, diet plans)
 * so UI tests can focus on the screen they are testing.
 */
const env = require('../config/env');

class ApiClient {
  /** @param {import('@playwright/test').APIRequestContext} request */
  constructor(request) {
    this.request = request;
  }

  async #send(method, path, { token, data } = {}) {
    const res = await this.request.fetch(env.apiURL + path, {
      method,
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const body = res.status() === 204 ? null : await res.json().catch(() => null);
    if (!res.ok()) {
      throw new Error(`${method} ${path} failed (${res.status()}): ${JSON.stringify(body)}`);
    }
    return body;
  }

  health() {
    return this.#send('GET', env.api.health);
  }

  /** Creates a user and returns { access_token, user } */
  register(user) {
    return this.#send('POST', env.api.register, { data: user });
  }

  login(username, password) {
    return this.#send('POST', env.api.login, { data: { username, password } });
  }

  updateProfile(token, profile) {
    return this.#send('PUT', env.api.profile, { token, data: profile });
  }

  addSteps(token, date, steps, note = '') {
    return this.#send('POST', env.api.steps, { token, data: { date, steps, note } });
  }

  createDietPlan(token, plan) {
    return this.#send('POST', env.api.dietPlans, { token, data: { mode: 'auto', ...plan } });
  }

  /** Raw call that does not throw – for negative API checks */
  async raw(method, path, { token, data } = {}) {
    return this.request.fetch(env.apiURL + path, {
      method,
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }
}

module.exports = { ApiClient };
