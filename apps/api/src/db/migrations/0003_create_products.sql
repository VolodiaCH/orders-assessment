CREATE TABLE products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_description TEXT NOT NULL,
  in_stock INTEGER NOT NULL DEFAULT 0 CHECK (in_stock >= 0),
  allow_selling_when_out_of_stock BOOLEAN NOT NULL DEFAULT false,
  category TEXT CHECK (category IN ('furniture', 'electronics')),
  price_gbp_minor INTEGER CHECK (price_gbp_minor >= 0),
  price_eur_minor INTEGER CHECK (price_eur_minor >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (price_gbp_minor IS NOT NULL OR price_eur_minor IS NOT NULL)
);
