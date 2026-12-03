// Unit tests that need no database: auth middleware, roles, withOrg, health, CORS.
const { ORG_A, auth, token } = require('./helpers');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const { withOrg } = require('../utils/withOrg');

describe('requireAuth / requireRole (S1)', () => {
  test('no token -> 401 with JSON error shape', async () => {
    const res = await request(app).get('/clients');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: expect.any(String) });
  });

  test('tampered token -> 401', async () => {
    const res = await request(app)
      .get('/clients')
      .set('Authorization', `Bearer ${token()}x`);
    expect(res.status).toBe(401);
  });

  test('expired token -> 401', async () => {
    const expired = jwt.sign({ role: 'editor', orgId: ORG_A }, process.env.JWT_SECRET, {
      expiresIn: -10
    });
    const res = await request(app).get('/clients').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  test.each([
    ['post', '/clients'],
    ['put', '/clients/update/000000000000000000000000'],
    ['delete', '/clients/000000000000000000000000'],
    ['post', '/events'],
    ['put', '/events/update/000000000000000000000000'],
    ['delete', '/events/000000000000000000000000'],
    ['put', '/events/register?event=000000000000000000000000&client=000000000000000000000000'],
    ['put', '/events/deregister?event=000000000000000000000000&client=000000000000000000000000'],
    ['post', '/services'],
    ['put', '/services/update/000000000000000000000000'],
    ['delete', '/services/000000000000000000000000']
  ])('viewer gets 403 on %s %s', async (method, url) => {
    const res = await request(app)[method](url).set(auth({ role: 'viewer' })).send({});
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: expect.any(String) });
  });
});

describe('withOrg', () => {
  test('always uses the org from the token, even if the filter tries to override it', () => {
    const req = { user: { orgId: ORG_A } };
    const f = withOrg({ name: 'x', orgId: '000000000000000000000000' }, req);
    expect(f.name).toBe('x');
    expect(f.orgId.toString()).toBe(ORG_A);
  });

  test('throws instead of returning an unscoped filter when there is no user', () => {
    expect(() => withOrg({}, {})).toThrow();
  });
});

describe('health, 404 and CORS (B2 / S1)', () => {
  test('GET /health works without login', async () => {
    const res = await request(app).get('/health');
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty('db');
  });

  test('unknown route -> 404 JSON', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: expect.any(String) });
  });

  test('malformed JSON body -> 400 JSON, no stack trace', async () => {
    const res = await request(app)
      .post('/users/login')
      .set('Content-Type', 'application/json')
      .send('{"username":');
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js/);
  });

  test('CORS allows the configured origin only', async () => {
    const ok = await request(app).get('/health').set('Origin', 'http://localhost:5173');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    const bad = await request(app).get('/health').set('Origin', 'http://evil.example');
    expect(bad.headers['access-control-allow-origin']).not.toBe('http://evil.example');
  });
});
