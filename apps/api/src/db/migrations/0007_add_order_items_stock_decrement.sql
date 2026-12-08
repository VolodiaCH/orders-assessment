ALTER TABLE order_items
  ADD COLUMN stock_decrement INTEGER NOT NULL DEFAULT 0
    CHECK (stock_decrement >= 0 AND stock_decrement <= quantity);
