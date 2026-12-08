CREATE TABLE customer_coupons (
  id BIGSERIAL PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  expired BOOLEAN NOT NULL DEFAULT false,
  discount_percentage INTEGER NOT NULL CHECK (discount_percentage BETWEEN 1 AND 100),
  category TEXT CHECK (category IN ('furniture', 'electronics')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (customer_id, code)
);

CREATE INDEX idx_customer_coupons_customer_id ON customer_coupons (customer_id);
