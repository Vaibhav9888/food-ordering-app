-- Adds role-based auth support and coupon system to an existing TableHop database.
-- Safe to run more than once (uses IF NOT EXISTS everywhere).

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin'));

CREATE TABLE IF NOT EXISTS coupons (
  code               TEXT PRIMARY KEY,
  discount_type      TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value     NUMERIC(10, 2) NOT NULL,
  min_order_amount   NUMERIC(10, 2) NOT NULL DEFAULT 0,
  expiry_date        DATE NOT NULL,
  usage_limit        INT NOT NULL DEFAULT 0,
  usage_count        INT NOT NULL DEFAULT 0,
  active             BOOLEAN NOT NULL DEFAULT true
);

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS discount NUMERIC(10, 2) NOT NULL DEFAULT 0;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS coupon_code TEXT;
