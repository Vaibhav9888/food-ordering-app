const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../../src/db', () => ({
  pool: { query: jest.fn() },
}));

const { pool } = require('../../src/db');
const couponsRouter = require('../../src/routes/coupons');

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/coupons', couponsRouter);
  return app;
}

function adminToken() {
  return jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET);
}

function customerToken() {
  return jwt.sign({ id: 2, role: 'customer' }, process.env.JWT_SECRET);
}

const dbCoupon = (overrides = {}) => ({
  code: 'SAVE10',
  discount_type: 'percentage',
  discount_value: '10',
  min_order_amount: '20',
  expiry_date: '2999-01-01',
  usage_limit: 5,
  usage_count: 0,
  active: true,
  ...overrides,
});

beforeEach(() => {
  pool.query.mockReset();
});

describe('GET /api/coupons', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await request(buildApp()).get('/api/coupons');
    expect(res.status).toBe(401);
  });

  it('rejects non-admin users', async () => {
    const res = await request(buildApp()).get('/api/coupons').set('Authorization', `Bearer ${customerToken()}`);
    expect(res.status).toBe(403);
  });

  it('returns coupons mapped to camelCase for admins', async () => {
    pool.query.mockResolvedValueOnce({ rows: [dbCoupon()] });

    const res = await request(buildApp()).get('/api/coupons').set('Authorization', `Bearer ${adminToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        code: 'SAVE10',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 20,
        expiryDate: '2999-01-01',
        usageLimit: 5,
        usageCount: 0,
        active: true,
      },
    ]);
  });
});

describe('POST /api/coupons', () => {
  const validBody = {
    code: 'new10',
    discountType: 'percentage',
    discountValue: 10,
    expiryDate: '2999-01-01',
  };

  it('rejects invalid discount types', async () => {
    const res = await request(buildApp())
      .post('/api/coupons')
      .set('Authorization', `Bearer ${adminToken()}`)
      .send({ ...validBody, discountType: 'bogus' });

    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('rejects a missing code, discountValue, or expiryDate', async () => {
    const res = await request(buildApp())
      .post('/api/coupons')
      .set('Authorization', `Bearer ${adminToken()}`)
      .send({ discountType: 'percentage' });

    expect(res.status).toBe(400);
  });

  it('rejects a duplicate coupon code', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ code: 'NEW10' }] });

    const res = await request(buildApp())
      .post('/api/coupons')
      .set('Authorization', `Bearer ${adminToken()}`)
      .send(validBody);

    expect(res.status).toBe(409);
  });

  it('normalizes the code to uppercase and creates the coupon', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    pool.query.mockResolvedValueOnce({ rows: [dbCoupon({ code: 'NEW10' })] });

    const res = await request(buildApp())
      .post('/api/coupons')
      .set('Authorization', `Bearer ${adminToken()}`)
      .send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.code).toBe('NEW10');

    const insertArgs = pool.query.mock.calls[1][1];
    expect(insertArgs[0]).toBe('NEW10');
    expect(insertArgs[3]).toBe(0); // default minOrderAmount
    expect(insertArgs[5]).toBe(0); // default usageLimit
    expect(insertArgs[6]).toBe(true); // default active
  });
});

describe('PUT /api/coupons/:code', () => {
  it('returns 404 when the coupon does not exist', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(buildApp())
      .put('/api/coupons/missing')
      .set('Authorization', `Bearer ${adminToken()}`)
      .send({ discountType: 'fixed', discountValue: 5, expiryDate: '2999-01-01' });

    expect(res.status).toBe(404);
  });

  it('updates and returns the coupon', async () => {
    pool.query.mockResolvedValueOnce({ rows: [dbCoupon({ discount_value: '5' })] });

    const res = await request(buildApp())
      .put('/api/coupons/save10')
      .set('Authorization', `Bearer ${adminToken()}`)
      .send({ discountType: 'fixed', discountValue: 5, expiryDate: '2999-01-01' });

    expect(res.status).toBe(200);
    expect(pool.query.mock.calls[0][1][6]).toBe('SAVE10');
  });
});

describe('PATCH /api/coupons/:code/toggle', () => {
  it('returns 404 when the coupon does not exist', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(buildApp())
      .patch('/api/coupons/missing/toggle')
      .set('Authorization', `Bearer ${adminToken()}`);
    expect(res.status).toBe(404);
  });

  it('toggles active state', async () => {
    pool.query.mockResolvedValueOnce({ rows: [dbCoupon({ active: false })] });
    const res = await request(buildApp())
      .patch('/api/coupons/save10/toggle')
      .set('Authorization', `Bearer ${adminToken()}`);
    expect(res.status).toBe(200);
    expect(res.body.active).toBe(false);
  });
});

describe('DELETE /api/coupons/:code', () => {
  it('deletes the coupon and returns 204', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(buildApp())
      .delete('/api/coupons/save10')
      .set('Authorization', `Bearer ${adminToken()}`);
    expect(res.status).toBe(204);
    expect(pool.query).toHaveBeenCalledWith('DELETE FROM coupons WHERE code = $1', ['SAVE10']);
  });
});

describe('POST /api/coupons/validate', () => {
  it('is available to any authenticated user, not just admins', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(buildApp())
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken()}`)
      .send({ code: 'NOPE', subtotal: 50 });
    expect(res.status).toBe(200);
  });

  it('returns valid:false with no DB call when no code is given', async () => {
    const res = await request(buildApp())
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken()}`)
      .send({ subtotal: 50 });

    expect(res.body).toEqual({ valid: false, message: 'Enter a coupon code.', discountAmount: 0 });
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('returns valid:false when the coupon code does not exist', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(buildApp())
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken()}`)
      .send({ code: 'GHOST', subtotal: 50 });
    expect(res.body.valid).toBe(false);
    expect(res.body.message).toMatch(/does not exist/i);
  });

  it('returns valid:false when the coupon is inactive', async () => {
    pool.query.mockResolvedValueOnce({ rows: [dbCoupon({ active: false })] });
    const res = await request(buildApp())
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken()}`)
      .send({ code: 'SAVE10', subtotal: 50 });
    expect(res.body.valid).toBe(false);
    expect(res.body.message).toMatch(/no longer active/i);
  });

  it('returns valid:false when the coupon has expired', async () => {
    pool.query.mockResolvedValueOnce({ rows: [dbCoupon({ expiry_date: '2000-01-01' })] });
    const res = await request(buildApp())
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken()}`)
      .send({ code: 'SAVE10', subtotal: 50 });
    expect(res.body.valid).toBe(false);
    expect(res.body.message).toMatch(/expired/i);
  });

  it('returns valid:false when the usage limit has been reached', async () => {
    pool.query.mockResolvedValueOnce({ rows: [dbCoupon({ usage_count: 5, usage_limit: 5 })] });
    const res = await request(buildApp())
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken()}`)
      .send({ code: 'SAVE10', subtotal: 50 });
    expect(res.body.valid).toBe(false);
    expect(res.body.message).toMatch(/usage limit/i);
  });

  it('returns valid:false when subtotal is below the minimum order amount', async () => {
    pool.query.mockResolvedValueOnce({ rows: [dbCoupon({ min_order_amount: '100' })] });
    const res = await request(buildApp())
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken()}`)
      .send({ code: 'SAVE10', subtotal: 50 });
    expect(res.body.valid).toBe(false);
    expect(res.body.message).toMatch(/minimum order of \$100.00/i);
  });

  it('computes a percentage discount correctly', async () => {
    pool.query.mockResolvedValueOnce({ rows: [dbCoupon({ discount_type: 'percentage', discount_value: '10' })] });
    const res = await request(buildApp())
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken()}`)
      .send({ code: 'SAVE10', subtotal: 50 });
    expect(res.body).toEqual({ valid: true, message: 'Coupon applied!', discountAmount: 5 });
  });

  it('computes a fixed discount, capped at the subtotal', async () => {
    pool.query.mockResolvedValueOnce({
      rows: [dbCoupon({ discount_type: 'fixed', discount_value: '999', min_order_amount: '0' })],
    });
    const res = await request(buildApp())
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken()}`)
      .send({ code: 'SAVE10', subtotal: 30 });
    expect(res.body).toEqual({ valid: true, message: 'Coupon applied!', discountAmount: 30 });
  });
});
