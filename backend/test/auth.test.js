const request = require('supertest');
const app = require('../src/app');
const { init } = require('../src/db');

let server;

beforeAll(async () => {
  // ensure in-memory DB is initialized and set secrets
  process.env.NODE_ENV = 'test';
  process.env.ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'test_access_secret_please_change';
  process.env.REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'test_refresh_secret_please_change';
  await init();
});

--describe('Auth flow', () => {
  const email = 'test@example.com';
  const password = 'correcthorsebatterystaple';
  let refreshToken, accessToken;

  test('Register', async () => {
    const res = await request(app).post('/api/auth/register').send({ email, password });
    expect(res.statusCode).toBe(201);
    expect(res.body.email).toBe(email);
  });

  test('Login', async () => {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    accessToken = res.body.accessToken;
    // capture Set-Cookie header for the refresh token
    const setCookie = res.headers['set-cookie'];
    expect(setCookie).toBeDefined();
    // extract cookie value
    const cookieHeader = Array.isArray(setCookie) ? setCookie[0].split(';')[0] : setCookie.split(';')[0];
    refreshToken = cookieHeader; // stored as 'wifto_refresh=<token>' string for subsequent requests
  });

  test('Access protected route with token', async () => {
    const res = await request(app).get('/api/protected/me').set('Authorization', `Bearer ${accessToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.email).toBe(email);
  });

  test('Refresh token', async () => {
    // send the cookie header
    const res = await request(app).post('/api/auth/refresh').set('Cookie', refreshToken).send();
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
  });

  test('Logout revokes token', async () => {
    const res1 = await request(app).post('/api/auth/logout').set('Cookie', refreshToken).send();
    expect(res1.statusCode).toBe(200);
    const res2 = await request(app).post('/api/auth/refresh').set('Cookie', refreshToken).send();
    expect(res2.statusCode).toBe(401);
  });
});
