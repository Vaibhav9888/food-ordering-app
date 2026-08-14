const express = require('express');
const request = require('supertest');

jest.mock('../../src/db', () => ({
  pool: { query: jest.fn() },
}));

const { pool } = require('../../src/db');
const restaurantsRouter = require('../../src/routes/restaurants');

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/restaurants', restaurantsRouter);
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => res.status(500).json({ error: 'Internal server error' }));
  return app;
}

beforeEach(() => {
  pool.query.mockReset();
});

describe('GET /api/restaurants', () => {
  it('groups menu items under their restaurant and orders by rating', async () => {
    pool.query
      .mockResolvedValueOnce({
        rows: [
          { id: 1, name: 'Pizza Place', rating: '4.5' },
          { id: 2, name: 'Empty Place', rating: '3.0' },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          { id: 10, restaurant_id: 1, name: 'Margherita' },
          { id: 11, restaurant_id: 1, name: 'Pepperoni' },
        ],
      });

    const res = await request(buildApp()).get('/api/restaurants');

    expect(res.status).toBe(200);
    expect(res.body[0].menu).toHaveLength(2);
    expect(res.body[1].menu).toEqual([]);
  });

  it('propagates DB errors to the error handler', async () => {
    pool.query.mockRejectedValueOnce(new Error('connection lost'));

    const res = await request(buildApp()).get('/api/restaurants');

    expect(res.status).toBe(500);
  });
});

describe('GET /api/restaurants/:id', () => {
  it('returns 404 for an unknown restaurant', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(buildApp()).get('/api/restaurants/999');

    expect(res.status).toBe(404);
  });

  it('returns the restaurant with its menu', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 1, name: 'Pizza Place' }] })
      .mockResolvedValueOnce({ rows: [{ id: 10, name: 'Margherita' }] });

    const res = await request(buildApp()).get('/api/restaurants/1');

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Pizza Place');
    expect(res.body.menu).toEqual([{ id: 10, name: 'Margherita' }]);
  });
});
