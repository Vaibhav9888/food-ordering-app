-- TableHop database schema (PostgreSQL)

CREATE TABLE restaurants (
  id               SERIAL PRIMARY KEY,
  name             TEXT NOT NULL,
  cuisine          TEXT[] NOT NULL DEFAULT '{}',
  rating           NUMERIC(2, 1) NOT NULL DEFAULT 0,
  price_range      SMALLINT NOT NULL CHECK (price_range BETWEEN 1 AND 3),
  delivery_time_minutes INT NOT NULL,
  address          TEXT NOT NULL,
  image_url        TEXT,
  description      TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE menu_items (
  id             SERIAL PRIMARY KEY,
  restaurant_id  INT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  description    TEXT,
  price          NUMERIC(8, 2) NOT NULL,
  category       TEXT NOT NULL,
  is_veg         BOOLEAN NOT NULL DEFAULT false,
  image_url      TEXT
);

CREATE TABLE users (
  id             SERIAL PRIMARY KEY,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  full_name      TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE coupons (
  code               TEXT PRIMARY KEY,
  discount_type      TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value     NUMERIC(10, 2) NOT NULL,
  min_order_amount   NUMERIC(10, 2) NOT NULL DEFAULT 0,
  expiry_date        DATE NOT NULL,
  usage_limit        INT NOT NULL DEFAULT 0,
  usage_count        INT NOT NULL DEFAULT 0,
  active             BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE orders (
  id                SERIAL PRIMARY KEY,
  user_id           INT REFERENCES users(id) ON DELETE SET NULL,
  restaurant_id     INT NOT NULL REFERENCES restaurants(id),
  status            TEXT NOT NULL DEFAULT 'placed'
                       CHECK (status IN ('placed', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
  delivery_address  TEXT NOT NULL,
  payment_method    TEXT NOT NULL CHECK (payment_method IN ('card', 'cash')),
  subtotal          NUMERIC(10, 2) NOT NULL,
  delivery_fee      NUMERIC(10, 2) NOT NULL,
  discount          NUMERIC(10, 2) NOT NULL DEFAULT 0,
  coupon_code       TEXT,
  total             NUMERIC(10, 2) NOT NULL,
  placed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  id             SERIAL PRIMARY KEY,
  order_id       INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id   INT NOT NULL REFERENCES menu_items(id),
  quantity       INT NOT NULL CHECK (quantity > 0),
  unit_price     NUMERIC(8, 2) NOT NULL
);

CREATE INDEX idx_menu_items_restaurant_id ON menu_items(restaurant_id);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
