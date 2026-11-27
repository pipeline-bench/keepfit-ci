/**
 * Base class for all service objects.
 * A service object wraps one area of the REST API (like a page object wraps one screen):
 * tests call service methods instead of building HTTP requests themselves.
 */
const env = require('../config/env');

class BaseService {
  /**
   * @param {import('@playwright/test').APIRequestContext} request
   * @param {string} [token] JWT access token (optional)
   */
  constructor(request, token) {
    this.request = request;
    this.token = token;
  }

  /** Same service, but sending the given token (or no token). */
  as(token) {
    return new this.constructor(this.request, token);
  }

  /** Builds a path from url/url.json, e.g. path('dietPlan', { id: 5 }) -> /api/diet-plans/5 */
  path(name, params = {}) {
    let p = env.endpoints[name];
    if (!p) throw new Error(`Unknown endpoint "${name}" in url/url.json`);
    for (const [k, v] of Object.entries(params)) p = p.replace(`{${k}}`, encodeURIComponent(v));
    return p;
  }

  headers(extra = {}) {
    return this.token ? { Authorization: `Bearer ${this.token}`, ...extra } : { ...extra };
  }

  get(url, options = {}) {
    return this.request.get(url, { ...options, headers: this.headers(options.headers) });
  }

  post(url, data, options = {}) {
    return this.request.post(url, { ...options, data, headers: this.headers(options.headers) });
  }

  put(url, data, options = {}) {
    return this.request.put(url, { ...options, data, headers: this.headers(options.headers) });
  }

  patch(url, data, options = {}) {
    return this.request.patch(url, { ...options, data, headers: this.headers(options.headers) });
  }

  delete(url, options = {}) {
    return this.request.delete(url, { ...options, headers: this.headers(options.headers) });
  }
}

module.exports = { BaseService };
