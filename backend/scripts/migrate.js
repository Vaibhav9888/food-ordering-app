require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool } = require('../src/db');

const ADMIN_EMAIL = 'admin@tablehop.com';
const ADMIN_PASSWORD = 'admin123';

const SEED_COUPONS = [
  { code: 'WELCOME10', discountType: 'percentage', discountValue: 10, minOrderAmount: 15, expiryDaysFromNow: 60, usageLimit: 500 },
  { code: 'FLAT5', discountType: 'fixed', discountValue: 5, minOrderAmount: 20, expiryDaysFromNow: 30, usageLimit: 200 },
];

async function runMigration() {
  const sql = fs.readFileSync(path.join(__dirname, '../db/migrations/001_add_auth_orders_coupons.sql'), 'utf8');
  await pool.query(sql);
  console.log('Migration applied (users.role, coupons table, orders.discount/coupon_code).');
}

async function seedAdmin() {
  const { rows } = await pool.query('SELECT id FROM users WHERE email = $1', [ADMIN_EMAIL]);
  if (rows.length > 0) {
    console.log('Admin user already exists, skipping.');
    return;
  }
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role) VALUES ($1, $2, $3, 'admin')`,
    [ADMIN_EMAIL, passwordHash, 'Admin'],
  );
  console.log(`Seeded admin user: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
}

async function seedCoupons() {
  for (const c of SEED_COUPONS) {
    const { rows } = await pool.query('SELECT code FROM coupons WHERE code = $1', [c.code]);
    if (rows.length > 0) continue;
    await pool.query(
      `INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, expiry_date, usage_limit)
       VALUES ($1, $2, $3, $4, CURRENT_DATE + $5::int, $6)`,
      [c.code, c.discountType, c.discountValue, c.minOrderAmount, c.expiryDaysFromNow, c.usageLimit],
    );
    console.log(`Seeded coupon: ${c.code}`);
  }
}

(async () => {
  try {
    await runMigration();
    await seedAdmin();
    await seedCoupons();
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
