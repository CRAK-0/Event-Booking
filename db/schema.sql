CREATE EXTENSION IF NOT EXISTS pgcrypto;

DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS ticket_categories CASCADE;
DROP TABLE IF EXISTS events CASCADE;

CREATE TABLE users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name      TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'USER'
                 CHECK (role IN ('USER', 'ADMIN')),   -- ← you write this
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE events (
  id            SERIAL PRIMARY KEY,
  title         TEXT NOT NULL,
  description   TEXT,
  category      TEXT NOT NULL,
  venue_name    TEXT NOT NULL,
  city          TEXT NOT NULL,
  starts_at     TIMESTAMPTZ NOT NULL,
  timezone      TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'DRAFT'
                CHECK (status IN ('DRAFT', 'PUBLISHED', 'CANCELLED')),
  poster_url    TEXT,
  source        TEXT NOT NULL DEFAULT 'admin'
                CHECK (source IN ('admin', 'ticketmaster')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ticket_categories (
  id                  SERIAL PRIMARY KEY,
  event_id            INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  price_paise         INTEGER NOT NULL CHECK (price_paise > 0),
  total_quantity      INTEGER NOT NULL CHECK (total_quantity > 0),
  available_quantity  INTEGER NOT NULL CHECK (available_quantity >= 0),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

  CHECK (available_quantity <= total_quantity),
  UNIQUE (event_id, name)
);

CREATE TABLE bookings(
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (status IN ('PENDING_PAYMENT','CONFIRMED','COMPLETED','EXPIRED','CANCELLED')),
  total_amount_paise INTEGER NOT NULL CHECK (total_amount_paise > 0),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE booking_items(
  id SERIAL PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  ticket_category_id INTEGER NOT NULL REFERENCES ticket_categories(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_paise INTEGER NOT NULL CHECK (unit_price_paise > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (booking_id, ticket_category_id)
);
CREATE TABLE tickets(
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_item_id INTEGER NOT NULL REFERENCES booking_items(id) ON DELETE CASCADE,
  qr_code TEXT NOT NULL UNIQUE,
  status  TEXT NOT NULL DEFAULT 'VALID' CHECK (status IN ('VALID','USED','CANCELLED')),
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);