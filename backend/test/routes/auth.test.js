const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

jest.mock('../../src/db', () => ({
  pool: { query: jest.fn() },
}));

const { pool } = require('../../src/db');
const authRouter = require('../../src/routes/auth');

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);
  return app;
}

beforeEach(() => {
  pool.query.mockReset();
});

describe('POST /api/auth/register', () => {
  it('rejects a missing name/email/password', async () => {
    const res = await request(buildApp()).post('/api/auth/register').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('rejects a password shorter than 4 characters', async () => {
    const res = await request(buildApp())
      .post('/api/auth/register')
      .send({ name: 'A', email: 'a@b.com', password: 'abc' });
    expect(res.status).toBe(400);
  });

  it('rejects registration when the email is already taken', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

    const res = await request(buildApp())
      .post('/api/auth/register')
      .send({ name: 'A', email: 'taken@b.com', password: 'abcd' });

    expect(res.status).toBe(409);
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  it('normalizes the email, hashes the password, and returns a token + user on success', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [] }) // existing-email check
      .mockResolvedValueOnce({
        rows: [{ id: 5, email: 'new@b.com', full_name: 'New Person', role: 'customer' }],
      }); // insert

    const res = await request(buildApp())
      .post('/api/auth/register')
      .send({ name: '  New Person  ', email: '  New@B.com  ', password: 'abcd' });

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ id: 5, name: 'New Person', email: 'new@b.com', role: 'customer' });
    expect(typeof res.body.token).toBe('string');

    const insertCall = pool.query.mock.calls[1];
    expect(insertCall[1][0]).toBe('new@b.com');
    expect(insertCall[1][2]).toBe('New Person');

    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded).toMatchObject({ id: 5, email: 'new@b.com', role: 'customer' });
  });
});

describe('POST /api/auth/login', () => {
  it('rejects a missing email or password', async () => {
    const res = await request(buildApp()).post('/api/auth/login').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('rejects an unknown email', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(buildApp())
      .post('/api/auth/login')
      .send({ email: 'nobody@b.com', password: 'abcd' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid email or password/i);
  });

  it('rejects an incorrect password', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 10);
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 1, email: 'a@b.com', password_hash: passwordHash, full_name: 'A', role: 'customer' }],
    });

    const res = await request(buildApp())
      .post('/api/auth/login')
      .send({ email: 'a@b.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
  });

  it('returns a token + user for correct credentials', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 10);
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 1, email: 'a@b.com', password_hash: passwordHash, full_name: 'A', role: 'admin' }],
    });

    const res = await request(buildApp())
      .post('/api/auth/login')
      .send({ email: 'A@B.com', password: 'correct-password' });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 1, name: 'A', email: 'a@b.com', role: 'admin' });

    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded.role).toBe('admin');
  });
});

describe('GET /api/auth/me', () => {
  function tokenFor(user) {
    return jwt.sign(user, process.env.JWT_SECRET);
  }

  it('rejects an unauthenticated request', async () => {
    const res = await request(buildApp()).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 404 when the user in the token no longer exists', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(buildApp())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenFor({ id: 99 })}`);

    expect(res.status).toBe(404);
  });

  it('returns the current user for a valid token', async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{ id: 3, email: 'me@b.com', full_name: 'Me', role: 'customer' }],
    });

    const res = await request(buildApp())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenFor({ id: 3 })}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 3, name: 'Me', email: 'me@b.com', role: 'customer' });
  });
});
