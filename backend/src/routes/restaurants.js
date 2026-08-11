const express = require('express');
const { pool } = require('../db');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM restaurants ORDER BY rating DESC');
    const { rows: menuRows } = await pool.query('SELECT * FROM menu_items ORDER BY category, name');

    const menuByRestaurant = new Map();
    for (const item of menuRows) {
      const list = menuByRestaurant.get(item.restaurant_id) ?? [];
      list.push(item);
      menuByRestaurant.set(item.restaurant_id, list);
    }

    res.json(rows.map((r) => ({ ...r, menu: menuByRestaurant.get(r.id) ?? [] })));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM restaurants WHERE id = $1', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }
    const { rows: menuRows } = await pool.query(
      'SELECT * FROM menu_items WHERE restaurant_id = $1 ORDER BY category, name',
      [req.params.id],
    );
    res.json({ ...rows[0], menu: menuRows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
