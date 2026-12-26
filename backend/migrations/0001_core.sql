-- Duck Backend core schema. Apply with a migration runner against a new development database.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS duck_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_subject text NOT NULL UNIQUE,
  public_id bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  username text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS duck_wallets (
  user_id uuid PRIMARY KEY REFERENCES duck_users(id) ON DELETE CASCADE,
  balance bigint NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS duck_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES duck_users(id) ON DELETE RESTRICT,
  amount bigint NOT NULL CHECK (amount <> 0),
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 80),
  reference_id text,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS duck_ledger_user_created_idx ON duck_ledger(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS duck_gamepasses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id text NOT NULL,
  owner_user_id uuid NOT NULL REFERENCES duck_users(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  price_duckdols bigint NOT NULL CHECK (price_duckdols >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS duck_gamepasses_game_status_idx ON duck_gamepasses(game_id, status);

CREATE TABLE IF NOT EXISTS duck_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES duck_users(id) ON DELETE RESTRICT,
  gamepass_id uuid NOT NULL REFERENCES duck_gamepasses(id) ON DELETE RESTRICT,
  purchased_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, gamepass_id)
);

CREATE TABLE IF NOT EXISTS duck_payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES duck_users(id) ON DELETE RESTRICT,
  pack_code text NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  currency char(3) NOT NULL DEFAULT 'BRL',
  status text NOT NULL DEFAULT 'disabled' CHECK (status IN ('disabled','pending','paid','cancelled','refunded')),
  provider_reference text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- There is deliberately no public endpoint or webhook that can mark an order as paid.
