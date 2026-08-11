const express = require('express');
const { pool } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const DELIVERY_FEE = 3.99;

function toOrder(row, items) {
  return {
    id: `ORD-${row.id}`,
    dbId: row.id,
    userId: row.user_id,
    customerEmail: row.customer_email,
    restaurantId: row.restaurant_id,
    status: row.status,
    deliveryAddress: row.delivery_address,
    paymentMethod: row.payment_method,
    subtotal: Number(row.subtotal),
    deliveryFee: Number(row.delivery_fee),
    discount: Number(row.discount),
    couponCode: row.coupon_code,
    total: Number(row.total),
    placedAt: row.placed_at,
    items: items.map((i) => ({
      menuItemId: i.menu_item_id,
      name: i.name,
      quantity: i.quantity,
      unitPrice: Number(i.unit_price),
    })),
  };
}

async function fetchOrderWithItems(orderId) {
  const { rows } = await pool.query(
    `SELECT o.*, u.email AS customer_email
     FROM orders o LEFT JOIN users u ON u.id = o.user_id
     WHERE o.id = $1`,
    [orderId],
  );
  if (rows.length === 0) return null;

  const { rows: itemRows } = await pool.query(
    `SELECT oi.*, mi.name FROM order_items oi
     JOIN menu_items mi ON mi.id = oi.menu_item_id
     WHERE oi.order_id = $1`,
    [orderId],
  );

  return toOrder(rows[0], itemRows);
}

// Body: { restaurantId, deliveryAddress, paymentMethod, couponCode, items: [{ menuItemId, quantity, unitPrice }] }
router.post('/', requireAuth, async (req, res, next) => {
  const { restaurantId, deliveryAddress, paymentMethod, couponCode, items } = req.body;

  if (!restaurantId || !deliveryAddress || !paymentMethod || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Missing required order fields' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    let discount = 0;
    let appliedCouponCode = null;

    if (couponCode) {
      const { rows: couponRows } = await client.query(
        'SELECT * FROM coupons WHERE code = $1 FOR UPDATE',
        [couponCode.toUpperCase().trim()],
      );
      const coupon = couponRows[0];
      if (
        coupon &&
        coupon.active &&
        new Date(coupon.expiry_date) >= new Date() &&
        coupon.usage_count < coupon.usage_limit &&
        subtotal >= Number(coupon.min_order_amount)
      ) {
        discount =
          coupon.discount_type === 'percentage'
            ? Math.round(subtotal * (Number(coupon.discount_value) / 100) * 100) / 100
            : Math.min(Number(coupon.discount_value), subtotal);
        appliedCouponCode = coupon.code;
        await client.query('UPDATE coupons SET usage_count = usage_count + 1 WHERE code = $1', [coupon.code]);
      }
    }

    const total = Math.max(0, subtotal + DELIVERY_FEE - discount);

    const { rows } = await client.query(
      `INSERT INTO orders (user_id, restaurant_id, delivery_address, payment_method, subtotal, delivery_fee, discount, coupon_code, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [req.user.id, restaurantId, deliveryAddress, paymentMethod, subtotal, DELIVERY_FEE, discount, appliedCouponCode, total],
    );
    const orderId = rows[0].id;

    for (const item of items) {
      await client.query(
        `INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [orderId, item.menuItemId, item.quantity, item.unitPrice],
      );
    }

    await client.query('COMMIT');
    const order = await fetchOrderWithItems(orderId);
    res.status(201).json(order);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id FROM orders WHERE user_id = $1 ORDER BY placed_at DESC',
      [req.user.id],
    );
    const orders = await Promise.all(rows.map((r) => fetchOrderWithItems(r.id)));
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT id FROM orders ORDER BY placed_at DESC');
    const orders = await Promise.all(rows.map((r) => fetchOrderWithItems(r.id)));
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['placed', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const orderId = req.params.id.replace(/^ORD-/, '');
    const { rows } = await pool.query('UPDATE orders SET status = $1 WHERE id = $2 RETURNING id', [status, orderId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const order = await fetchOrderWithItems(orderId);
    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const orderId = req.params.id.replace(/^ORD-/, '');
    const order = await fetchOrderWithItems(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (req.user.role !== 'admin' && order.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to view this order' });
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
