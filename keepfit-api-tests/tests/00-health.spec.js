/**
 * 00 – Health (smoke): the API is up and documented before the deeper suites run.
 */
const { test, expect } = require('../utils/fixtures');
const env = require('../config/env');

test.describe('Health – API is up', () => {
  test('health endpoint returns ok', async ({ request }) => {
    const res = await request.get(env.endpoints.health);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    expect(await res.json()).toEqual({ status: 'ok', app: 'Keep Fit' });
  });

  test('health endpoint answers within one second', async ({ request }) => {
    const start = Date.now();
    const res = await request.get(env.endpoints.health);
    expect(res.ok()).toBe(true);
    expect(Date.now() - start).toBeLessThan(1000);
  });

  test('OpenAPI schema lists the main endpoints', async ({ request }) => {
    const res = await request.get(env.openapi);
    expect(res.status()).toBe(200);
    const schema = await res.json();
    expect(schema.info.title).toBe('Keep Fit API');
    const paths = Object.keys(schema.paths);
    for (const p of ['/api/auth/register', '/api/auth/login', '/api/profile', '/api/steps', '/api/diet-plans']) {
      expect(paths).toContain(p);
    }
  });

  test('interactive API docs page is available', async ({ request }) => {
    const res = await request.get(env.docs, { headers: { Accept: 'text/html' } });
    expect(res.status()).toBe(200);
    expect((await res.text()).toLowerCase()).toContain('swagger');
  });

  test('unknown endpoint returns 404', async ({ request }) => {
    const res = await request.get('/api/does-not-exist');
    expect(res.status()).toBe(404);
    expect(await res.json()).toEqual({ detail: 'Not Found' });
  });
});
