-- Development-only DuckDols pack orders. No real-money payment is processed here.
CREATE TABLE IF NOT EXISTS duckdols_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES duck_users(id) ON DELETE RESTRICT,
  pack_code text NOT NULL CHECK (pack_code IN ('starter','plus','mega','ultra')),
  duckdols_amount bigint NOT NULL CHECK (duckdols_amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','credited','cancelled')),
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  credited_at timestamptz,
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS duckdols_orders_user_created_idx
  ON duckdols_orders(user_id, created_at DESC);
