/**
 * Central place for environment settings.
 * Values come from url/url.json and can be overridden with environment variables:
 *   BASE_URL=http://localhost:5173 API_URL=http://localhost:8000 npm test
 */
const urls = require('../url/url.json');

module.exports = {
  baseURL: process.env.BASE_URL || urls.baseUrl,
  apiURL: process.env.API_URL || urls.apiUrl,
  pages: urls.pages,
  api: urls.api,
  // Key the React app uses to store the login token in localStorage
  tokenKey: 'keepfit_token',
  // Default password for generated test users
  defaultPassword: process.env.TEST_PASSWORD || 'Test1234!',
};
