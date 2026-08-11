const express = require('express');
const { pool } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function toCoupon(row) {
  return {
    code: row.code,
    discountType: row.discount_type,
    discountValue: Number(row.discount_value),
    minOrderAmount: Number(row.min_order_amount),
    expiryDate: row.expiry_date,
    usageLimit: row.usage_limit,
    usageCount: row.usage_count,
    active: row.active,
  };
}

router.get('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM coupons ORDER BY code');
    res.json(rows.map(toCoupon));
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { code, discountType, discountValue, minOrderAmount, expiryDate, usageLimit, active } = req.body;
    const normalizedCode = code?.trim().toUpperCase();

    if (!normalizedCode || !['percentage', 'fixed'].includes(discountType) || !discountValue || !expiryDate) {
      return res.status(400).json({ error: 'Missing or invalid coupon fields' });
    }

    const { rows: existing } = await pool.query('SELECT code FROM coupons WHERE code = $1', [normalizedCode]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'A coupon with this code already exists.' });
    }

    const { rows } = await pool.query(
      `INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, expiry_date, usage_limit, active)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [normalizedCode, discountType, discountValue, minOrderAmount ?? 0, expiryDate, usageLimit ?? 0, active ?? true],
    );
    res.status(201).json(toCoupon(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.put('/:code', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { discountType, discountValue, minOrderAmount, expiryDate, usageLimit, active } = req.body;
    const { rows } = await pool.query(
      `UPDATE coupons SET discount_type = $1, discount_value = $2, min_order_amount = $3,
         expiry_date = $4, usage_limit = $5, active = $6
       WHERE code = $7 RETURNING *`,
      [discountType, discountValue, minOrderAmount, expiryDate, usageLimit, active, req.params.code.toUpperCase()],
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Coupon not found' });
    }
    res.json(toCoupon(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.patch('/:code/toggle', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'UPDATE coupons SET active = NOT active WHERE code = $1 RETURNING *',
      [req.params.code.toUpperCase()],
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Coupon not found' });
    }
    res.json(toCoupon(rows[0]));
  } catch (err) {
    next(err);
  }
});

router.delete('/:code', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await pool.query('DELETE FROM coupons WHERE code = $1', [req.params.code.toUpperCase()]);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// Body: { code, subtotal } — any logged-in customer can check a coupon before placing an order.
router.post('/validate', requireAuth, async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    const normalizedCode = code?.trim().toUpperCase();

    if (!normalizedCode) {
      return res.json({ valid: false, message: 'Enter a coupon code.', discountAmount: 0 });
    }

    const { rows } = await pool.query('SELECT * FROM coupons WHERE code = $1', [normalizedCode]);
    const coupon = rows[0];

    if (!coupon) {
      return res.json({ valid: false, message: 'This coupon code does not exist.', discountAmount: 0 });
    }
    if (!coupon.active) {
      return res.json({ valid: false, message: 'This coupon is no longer active.', discountAmount: 0 });
    }
    if (new Date(coupon.expiry_date) < new Date()) {
      return res.json({ valid: false, message: 'This coupon has expired.', discountAmount: 0 });
    }
    if (coupon.usage_count >= coupon.usage_limit) {
      return res.json({ valid: false, message: 'This coupon has reached its usage limit.', discountAmount: 0 });
    }
    if (subtotal < Number(coupon.min_order_amount)) {
      return res.json({
        valid: false,
        message: `Minimum order of $${Number(coupon.min_order_amount).toFixed(2)} required for this coupon.`,
        discountAmount: 0,
      });
    }

    const discountAmount =
      coupon.discount_type === 'percentage'
        ? Math.round(subtotal * (Number(coupon.discount_value) / 100) * 100) / 100
        : Math.min(Number(coupon.discount_value), subtotal);

    res.json({ valid: true, message: 'Coupon applied!', discountAmount });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
