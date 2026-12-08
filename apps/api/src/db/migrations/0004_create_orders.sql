CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id TEXT NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  order_status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (order_status IN ('pending_payment', 'paid', 'expired', 'refunded')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'failed', 'paid', 'refunded')),
  currency TEXT NOT NULL CHECK (currency IN ('GBP', 'EUR')),
  delivery_country TEXT NOT NULL CHECK (delivery_country IN ('GB', 'IE')),
  subtotal_minor INTEGER NOT NULL CHECK (subtotal_minor >= 0),
  discount_minor INTEGER NOT NULL DEFAULT 0 CHECK (discount_minor >= 0),
  taxable_amount_minor INTEGER NOT NULL CHECK (taxable_amount_minor >= 0),
  vat_rate_percentage INTEGER NOT NULL CHECK (vat_rate_percentage >= 0),
  vat_minor INTEGER NOT NULL CHECK (vat_minor >= 0),
  total_minor INTEGER NOT NULL CHECK (total_minor >= 0),
  applied_coupon_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  paid_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ
);

CREATE INDEX idx_orders_customer_id ON orders (customer_id);
CREATE INDEX idx_orders_status_expires_at ON orders (order_status, expires_at);
