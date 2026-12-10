import { describe, it, beforeAll, afterAll, beforeEach, expect } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { app, request, startDb, stopDb, clearDb, register } = require('./helpers');

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

describe('auth', () => {
  it('registers a user and hides the password hash', async () => {
    const { res } = await register('Alice');
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('alice@example.com');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|Password123/);
  });
  it('rejects duplicate email and invalid input', async () => {
    await register('Alice');
    expect((await register('Alice2', 'alice@example.com')).res.status).toBe(409);
    const bad = await request(app).post('/api/auth/register').send({ name: 'x', email: 'nope', password: 'short' });
    expect(bad.status).toBe(400);
  });
  it('logs in with valid credentials', async () => {
    await register('Alice');
    const res = await request(app).post('/api/auth/login').send({ email: 'ALICE@example.com', password: 'Password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });
  it('rejects wrong password and unknown email with the same message', async () => {
    await register('Alice');
    const a = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'wrongpass1' });
    const b = await request(app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'wrongpass1' });
    expect(a.status).toBe(401); expect(b.status).toBe(401);
    expect(a.body.error.message).toBe(b.body.error.message);
  });
  it('protects routes', async () => {
    expect((await request(app).get('/api/documents')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
    const { token } = await register('Alice');
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.body.user.name).toBe('Alice');
  });
});
