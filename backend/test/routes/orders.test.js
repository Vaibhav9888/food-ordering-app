const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../../src/db', () => ({
  pool: { query: jest.fn(), connect: jest.fn() },
}));

const { pool } = require('../../src/db');
const ordersRouter = require('../../src/routes/orders');

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/orders', ordersRouter);
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => res.status(500).json({ error: 'Internal server error' }));
  return app;
}

function tokenFor(user) {
  return jwt.sign(user, process.env.JWT_SECRET);
}

const customer = { id: 1, role: 'customer' };
const admin = { id: 9, role: 'admin' };

function mockClient() {
  return { query: jest.fn(), release: jest.fn() };
}

const orderRow = (overrides = {}) => ({
  id: 42,
  user_id: 1,
  customer_email: 'a@b.com',
  restaurant_id: 3,
  status: 'placed',
  delivery_address: '123 Main St',
  payment_method: 'card',
  subtotal: '20.00',
  delivery_fee: '3.99',
  discount: '0',
  coupon_code: null,
  total: '23.99',
  placed_at: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const itemRow = (overrides = {}) => ({
  menu_item_id: 5,
  name: 'Burger',
  quantity: 2,
  unit_price: '10.00',
  ...overrides,
});

/** Sets up pool.query to answer the two fetchOrderWithItems calls used after a status/list operation. */
function mockFetchOrder(order = orderRow(), items = [itemRow()]) {
  pool.query.mockResolvedValueOnce({ rows: [order] }).mockResolvedValueOnce({ rows: items });
}

beforeEach(() => {
  pool.query.mockReset();
  pool.connect.mockReset();
});

describe('POST /api/orders', () => {
  const body = {
    restaurantId: 3,
    deliveryAddress: '123 Main St',
    paymentMethod: 'card',
    couponCode: null,
    items: [{ menuItemId: 5, quantity: 2, unitPrice: 10 }],
  };

  it('rejects an unauthenticated request', async () => {
    const res = await request(buildApp()).post('/api/orders').send(body);
    expect(res.status).toBe(401);
  });

  it('rejects a request missing required fields without opening a DB connection', async () => {
    const res = await request(buildApp())
      .post('/api/orders')
      .set('Authorization', `Bearer ${tokenFor(customer)}`)
      .send({ restaurantId: 3 });

    expect(res.status).toBe(400);
    expect(pool.connect).not.toHaveBeenCalled();
  });

  it('rejects an empty items array', async () => {
    const res = await request(buildApp())
      .post('/api/orders')
      .set('Authorization', `Bearer ${tokenFor(customer)}`)
      .send({ ...body, items: [] });

    expect(res.status).toBe(400);
  });

  it('creates an order without a coupon, computing subtotal and total', async () => {
    const client = mockClient();
    pool.connect.mockResolvedValueOnce(client);
    client.query.mockImplementation((sql) => {
      if (sql === 'BEGIN' || sql === 'COMMIT') return Promise.resolve();
      if (sql.startsWith('INSERT INTO orders')) return Promise.resolve({ rows: [{ id: 42 }] });
      if (sql.startsWith('INSERT INTO order_items')) return Promise.resolve({});
      throw new Error(`unexpected client query: ${sql}`);
    });
    mockFetchOrder();

    const res = await request(buildApp())
      .post('/api/orders')
      .set('Authorization', `Bearer ${tokenFor(customer)}`)
      .send(body);

    expect(res.status).toBe(201);
    expect(client.query).toHaveBeenCalledWith('BEGIN');
    expect(client.query).toHaveBeenCalledWith('COMMIT');
    expect(client.release).toHaveBeenCalledTimes(1);

    const insertOrderCall = client.query.mock.calls.find(([sql]) => sql.startsWith('INSERT INTO orders'));
    const [, params] = insertOrderCall;
    expect(params[4]).toBe(20); // subtotal = 2 * 10
    expect(params[5]).toBe(3.99); // delivery fee
    expect(params[6]).toBe(0); // discount
    expect(params[8]).toBeCloseTo(23.99); // total

    expect(res.body.id).toBe('ORD-42');
  });

  it('applies a valid percentage coupon and increments its usage count', async () => {
    const client = mockClient();
    pool.connect.mockResolvedValueOnce(client);
    client.query.mockImplementation((sql) => {
      if (sql === 'BEGIN' || sql === 'COMMIT') return Promise.resolve();
      if (sql.includes('FROM coupons WHERE code')) {
        return Promise.resolve({
          rows: [
            {
              code: 'SAVE10',
              discount_type: 'percentage',
              discount_value: '10',
              min_order_amount: '0',
              expiry_date: '2999-01-01',
              usage_limit: 5,
              usage_count: 0,
              active: true,
            },
          ],
        });
      }
      if (sql.startsWith('UPDATE coupons')) return Promise.resolve({});
      if (sql.startsWith('INSERT INTO orders')) return Promise.resolve({ rows: [{ id: 42 }] });
      if (sql.startsWith('INSERT INTO order_items')) return Promise.resolve({});
      throw new Error(`unexpected client query: ${sql}`);
    });
    mockFetchOrder(orderRow({ discount: '2.00', coupon_code: 'SAVE10' }));

    const res = await request(buildApp())
      .post('/api/orders')
      .set('Authorization', `Bearer ${tokenFor(customer)}`)
      .send({ ...body, couponCode: 'save10' });

    expect(res.status).toBe(201);
    expect(client.query).toHaveBeenCalledWith('UPDATE coupons SET usage_count = usage_count + 1 WHERE code = $1', [
      'SAVE10',
    ]);

    const insertOrderCall = client.query.mock.calls.find(([sql]) => sql.startsWith('INSERT INTO orders'));
    expect(insertOrderCall[1][6]).toBe(2); // discount = 10% of 20
    expect(insertOrderCall[1][7]).toBe('SAVE10');
  });

  it('ignores an expired coupon and applies no discount', async () => {
    const client = mockClient();
    pool.connect.mockResolvedValueOnce(client);
    client.query.mockImplementation((sql) => {
      if (sql === 'BEGIN' || sql === 'COMMIT') return Promise.resolve();
      if (sql.includes('FROM coupons WHERE code')) {
        return Promise.resolve({
          rows: [
            {
              code: 'EXPIRED',
              discount_type: 'fixed',
              discount_value: '5',
              min_order_amount: '0',
              expiry_date: '2000-01-01',
              usage_limit: 5,
              usage_count: 0,
              active: true,
            },
          ],
        });
      }
      if (sql.startsWith('INSERT INTO orders')) return Promise.resolve({ rows: [{ id: 42 }] });
      if (sql.startsWith('INSERT INTO order_items')) return Promise.resolve({});
      throw new Error(`unexpected client query: ${sql}`);
    });
    mockFetchOrder();

    const res = await request(buildApp())
      .post('/api/orders')
      .set('Authorization', `Bearer ${tokenFor(customer)}`)
      .send({ ...body, couponCode: 'expired' });

    expect(res.status).toBe(201);
    const updateCoupon = client.query.mock.calls.find(([sql]) => sql.startsWith('UPDATE coupons'));
    expect(updateCoupon).toBeUndefined();

    const insertOrderCall = client.query.mock.calls.find(([sql]) => sql.startsWith('INSERT INTO orders'));
    expect(insertOrderCall[1][6]).toBe(0); // discount
    expect(insertOrderCall[1][7]).toBeNull(); // couponCode
  });

  it('rolls back the transaction and releases the client when the insert fails', async () => {
    const client = mockClient();
    pool.connect.mockResolvedValueOnce(client);
    client.query.mockImplementation((sql) => {
      if (sql === 'BEGIN') return Promise.resolve();
      if (sql === 'ROLLBACK') return Promise.resolve();
      if (sql.startsWith('INSERT INTO orders')) return Promise.reject(new Error('db exploded'));
      throw new Error(`unexpected client query: ${sql}`);
    });

    const res = await request(buildApp())
      .post('/api/orders')
      .set('Authorization', `Bearer ${tokenFor(customer)}`)
      .send(body);

    expect(res.status).toBe(500);
    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
    expect(client.release).toHaveBeenCalledTimes(1);
  });
});

describe('GET /api/orders/mine', () => {
  it('rejects an unauthenticated request', async () => {
    const res = await request(buildApp()).get('/api/orders/mine');
    expect(res.status).toBe(401);
  });

  it("returns only the current user's orders", async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 42 }] });
    mockFetchOrder();

    const res = await request(buildApp())
      .get('/api/orders/mine')
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(pool.query.mock.calls[0][1]).toEqual([1]);
  });
});

describe('GET /api/orders', () => {
  it('rejects a non-admin user', async () => {
    const res = await request(buildApp()).get('/api/orders').set('Authorization', `Bearer ${tokenFor(customer)}`);
    expect(res.status).toBe(403);
  });

  it('returns all orders for an admin', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 42 }] });
    mockFetchOrder();

    const res = await request(buildApp()).get('/api/orders').set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

describe('PATCH /api/orders/:id/status', () => {
  it('rejects an invalid status value', async () => {
    const res = await request(buildApp())
      .patch('/api/orders/ORD-42/status')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ status: 'not-a-status' });

    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('rejects a non-admin user', async () => {
    const res = await request(buildApp())
      .patch('/api/orders/ORD-42/status')
      .set('Authorization', `Bearer ${tokenFor(customer)}`)
      .send({ status: 'confirmed' });

    expect(res.status).toBe(403);
  });

  it('returns 404 when the order does not exist', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(buildApp())
      .patch('/api/orders/ORD-999/status')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ status: 'confirmed' });

    expect(res.status).toBe(404);
  });

  it('strips the ORD- prefix and updates the status', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ id: 42 }] });
    mockFetchOrder(orderRow({ status: 'confirmed' }));

    const res = await request(buildApp())
      .patch('/api/orders/ORD-42/status')
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ status: 'confirmed' });

    expect(res.status).toBe(200);
    expect(pool.query.mock.calls[0][1]).toEqual(['confirmed', '42']);
    expect(res.body.status).toBe('confirmed');
  });
});

describe('GET /api/orders/:id', () => {
  it('returns 404 when the order does not exist', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(buildApp())
      .get('/api/orders/ORD-999')
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(res.status).toBe(404);
  });

  it("forbids a customer from viewing another user's order", async () => {
    mockFetchOrder(orderRow({ user_id: 55 }));

    const res = await request(buildApp())
      .get('/api/orders/ORD-42')
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(res.status).toBe(403);
  });

  it('allows the owning customer to view their order', async () => {
    mockFetchOrder(orderRow({ user_id: 1 }));

    const res = await request(buildApp())
      .get('/api/orders/ORD-42')
      .set('Authorization', `Bearer ${tokenFor(customer)}`);

    expect(res.status).toBe(200);
  });

  it("allows an admin to view any user's order", async () => {
    mockFetchOrder(orderRow({ user_id: 55 }));

    const res = await request(buildApp()).get('/api/orders/ORD-42').set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(res.status).toBe(200);
  });
});
