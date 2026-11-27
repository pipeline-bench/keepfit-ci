/**
 * Central place for environment settings.
 * Values come from url/url.json and can be overridden with environment variables:
 *   API_URL=http://localhost:8000 npm test
 */
const urls = require('../url/url.json');

module.exports = {
  apiURL: process.env.API_URL || urls.apiUrl,
  docs: urls.docs,
  openapi: urls.openapi,
  endpoints: urls.endpoints,
  // Default password for generated test users
  defaultPassword: process.env.TEST_PASSWORD || 'Test1234!',
};
