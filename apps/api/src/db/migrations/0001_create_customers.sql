CREATE TABLE customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  delivery_country TEXT NOT NULL CHECK (delivery_country IN ('GB', 'IE')),
  order_currency TEXT NOT NULL CHECK (order_currency IN ('GBP', 'EUR')),
  completed_orders_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_orders_count >= 0),
  abandoned_orders_count INTEGER NOT NULL DEFAULT 0 CHECK (abandoned_orders_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
