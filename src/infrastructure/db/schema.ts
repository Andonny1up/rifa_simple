export const SCHEMA_SQL = `
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'ORGANIZER' CHECK (role IN ('ADMIN', 'ORGANIZER')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS raffles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(80) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  prize VARCHAR(240),
  ticket_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  currency VARCHAR(12) NOT NULL DEFAULT 'Bs',
  total_tickets INTEGER NOT NULL DEFAULT 500 CHECK (total_tickets >= 10 AND total_tickets <= 10000),
  draw_date VARCHAR(60),
  image_data TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DRAWN', 'CLOSED')),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS raffle_organizers (
  raffle_id UUID NOT NULL REFERENCES raffles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (raffle_id, user_id)
);

CREATE TABLE IF NOT EXISTS tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  raffle_id UUID NOT NULL REFERENCES raffles(id) ON DELETE CASCADE,
  ticket_number INTEGER NOT NULL CHECK (ticket_number >= 1),
  buyer_name VARCHAR(160) NOT NULL,
  buyer_phone VARCHAR(50) NOT NULL,
  buyer_ci VARCHAR(50),
  notes TEXT,
  sold_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  sold_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (raffle_id, ticket_number)
);

CREATE TABLE IF NOT EXISTS draw_winners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  raffle_id UUID NOT NULL REFERENCES raffles(id) ON DELETE CASCADE,
  ticket_number INTEGER NOT NULL,
  buyer_name VARCHAR(160) NOT NULL,
  buyer_phone VARCHAR(50) NOT NULL,
  buyer_ci VARCHAR(50),
  prize_label VARCHAR(200),
  drawn_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  drawn_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE raffles ADD COLUMN IF NOT EXISTS image_data TEXT;

CREATE INDEX IF NOT EXISTS idx_raffles_owner ON raffles(owner_id);
CREATE INDEX IF NOT EXISTS idx_raffle_organizers_user ON raffle_organizers(user_id);
CREATE INDEX IF NOT EXISTS idx_tickets_raffle ON tickets(raffle_id);
CREATE INDEX IF NOT EXISTS idx_tickets_raffle_ci ON tickets(raffle_id, buyer_ci);
CREATE INDEX IF NOT EXISTS idx_draw_winners_raffle ON draw_winners(raffle_id);
`;
