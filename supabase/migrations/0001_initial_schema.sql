-- KARMEY Initial PostgreSQL + PostGIS Schema (Supabase)
-- Safe, non-destructive initial migration.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Core Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('worker', 'hirer', 'admin', 'helper')),
  preferred_lang TEXT NOT NULL DEFAULT 'hi' CHECK (preferred_lang IN ('hi', 'mr', 'en')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- 2. Canonical Mumbai Localities (A1)
CREATE TABLE IF NOT EXISTS localities (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  parent_area TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Mumbai',
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  geom GEOGRAPHY(Point, 4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography) STORED,
  aliases TEXT[] NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_localities_geom ON localities USING GIST (geom);

-- 3. Trades & Skills Taxonomy (A3)
CREATE TABLE IF NOT EXISTS trades (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  trade_id TEXT NOT NULL REFERENCES trades(id),
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  synonyms TEXT[] NOT NULL DEFAULT '{}'
);

-- 4. Worker Profiles, Skills, Locations & Availability (A1, A2, A12)
CREATE TABLE IF NOT EXISTS worker_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  trade_id TEXT NOT NULL REFERENCES trades(id),
  experience_years INTEGER CHECK (experience_years >= 0 AND experience_years <= 60),
  wage_min INTEGER CHECK (wage_min >= 0),
  wage_max INTEGER CHECK (wage_max >= 0),
  wage_unit TEXT NOT NULL DEFAULT 'day' CHECK (wage_unit IN ('day', 'visit')),
  languages TEXT[] NOT NULL DEFAULT '{hi}',
  bio_transcript TEXT,
  needs_review_skills TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'suspended')),
  availability_days TEXT[] NOT NULL DEFAULT '{}',
  availability_windows TEXT[] NOT NULL DEFAULT '{}',
  available_today BOOLEAN NOT NULL DEFAULT false,
  availability_updated_at TIMESTAMPTZ,
  created_by_helper_id UUID REFERENCES users(id),
  helper_otp_confirmed_at TIMESTAMPTZ,
  card_slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS worker_skills (
  worker_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id),
  PRIMARY KEY (worker_id, skill_id)
);

CREATE TABLE IF NOT EXISTS worker_locations (
  worker_id UUID PRIMARY KEY REFERENCES worker_profiles(id) ON DELETE CASCADE,
  locality_id TEXT NOT NULL REFERENCES localities(id),
  radius_km INTEGER NOT NULL DEFAULT 5 CHECK (radius_km >= 1 AND radius_km <= 30)
);

-- 5. Hirer Profiles
CREATE TABLE IF NOT EXISTS hirer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  hirer_type TEXT NOT NULL DEFAULT 'household' CHECK (hirer_type IN ('household', 'contractor', 'society', 'business')),
  primary_locality_id TEXT REFERENCES localities(id),
  saved_worker_ids UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Jobs & Job Skills (B)
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hirer_id UUID NOT NULL REFERENCES hirer_profiles(id) ON DELETE CASCADE,
  trade_id TEXT NOT NULL REFERENCES trades(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  locality_id TEXT NOT NULL REFERENCES localities(id),
  preferred_date DATE NOT NULL,
  preferred_window TEXT NOT NULL DEFAULT 'morning' CHECK (preferred_window IN ('morning', 'afternoon', 'evening', 'flexible')),
  budget_min INTEGER,
  budget_max INTEGER,
  materials_note TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'shortlisted', 'unlocked', 'hired', 'not_hired', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS job_skills (
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id),
  PRIMARY KEY (job_id, skill_id)
);

-- 7. Matches & Applications
CREATE TABLE IF NOT EXISTS matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  distance_km DOUBLE PRECISION NOT NULL,
  availability_fresh BOOLEAN NOT NULL DEFAULT false,
  expressed_interest BOOLEAN NOT NULL DEFAULT false,
  explanation_en TEXT NOT NULL,
  explanation_hi TEXT NOT NULL,
  explanation_mr TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, worker_id)
);

CREATE TABLE IF NOT EXISTS job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'interested' CHECK (status IN ('interested', 'withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, worker_id)
);

-- 8. DPDP Consents (A14)
CREATE TABLE IF NOT EXISTS contact_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL CHECK (consent_type IN ('voice_processing', 'hirer_contact', 'notifications')),
  granted BOOLEAN NOT NULL,
  version TEXT NOT NULL,
  consented_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Credit Packs, Wallets, Payments & Immutable Ledger (A8, A9, A10)
CREATE TABLE IF NOT EXISTS credit_packs (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  credits INTEGER NOT NULL CHECK (credits > 0),
  price_inr INTEGER NOT NULL CHECK (price_inr > 0),
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS credit_wallets (
  hirer_id UUID PRIMARY KEY REFERENCES hirer_profiles(id) ON DELETE CASCADE,
  balance_credits INTEGER NOT NULL DEFAULT 0 CHECK (balance_credits >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payment_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hirer_id UUID NOT NULL REFERENCES hirer_profiles(id) ON DELETE CASCADE,
  pack_id TEXT NOT NULL REFERENCES credit_packs(id),
  amount_inr INTEGER NOT NULL,
  credits INTEGER NOT NULL,
  provider TEXT NOT NULL,
  provider_order_id TEXT NOT NULL,
  upi_intent_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'pending', 'paid', 'failed')),
  idempotency_key TEXT UNIQUE NOT NULL,
  invoice_number TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  verified_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS contact_unlocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hirer_id UUID NOT NULL REFERENCES hirer_profiles(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  credits_spent INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'reversed_auto', 'reversed_admin')),
  idempotency_key TEXT UNIQUE NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  problem_reported_at TIMESTAMPTZ,
  problem_reason TEXT CHECK (problem_reason IN ('wrong_number', 'switched_off', 'worker_unavailable', 'worker_not_interested')),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hirer_id UUID NOT NULL REFERENCES hirer_profiles(id) ON DELETE CASCADE,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('purchase', 'unlock_debit', 'reversal_auto', 'reversal_admin', 'admin_adjustment')),
  credits_delta INTEGER NOT NULL,
  amount_inr INTEGER NOT NULL DEFAULT 0,
  payment_order_id UUID REFERENCES payment_orders(id),
  unlock_id UUID REFERENCES contact_unlocks(id),
  idempotency_key TEXT UNIQUE NOT NULL,
  invoice_number TEXT,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Engagements, Reports, Admin Audit, AI Cost & Analytics (A11, A15, B)
CREATE TABLE IF NOT EXISTS engagements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  hirer_id UUID NOT NULL REFERENCES hirer_profiles(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  unlock_id UUID REFERENCES contact_unlocks(id),
  outcome TEXT NOT NULL DEFAULT 'discussed' CHECK (outcome IN ('discussed', 'hired', 'not_hired', 'completed')),
  rating_emoji TEXT CHECK (rating_emoji IN ('happy', 'neutral', 'unhappy')),
  feedback_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID NOT NULL REFERENCES users(id),
  target_type TEXT NOT NULL CHECK (target_type IN ('worker', 'hirer', 'job', 'unlock')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES users(id),
  action_type TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  operation TEXT NOT NULL CHECK (operation IN ('stt', 'extraction')),
  provider TEXT NOT NULL,
  audio_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  estimated_cost_inr DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name TEXT NOT NULL,
  user_id UUID REFERENCES users(id),
  role TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'sms', 'push')),
  event_type TEXT NOT NULL,
  locale TEXT NOT NULL,
  deep_link TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- PostGIS Distance Helper
CREATE OR REPLACE FUNCTION karmey_distance_km(lat1 DOUBLE PRECISION, lng1 DOUBLE PRECISION, lat2 DOUBLE PRECISION, lng2 DOUBLE PRECISION)
RETURNS DOUBLE PRECISION
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT ST_Distance(
    ST_SetSRID(ST_MakePoint(lng1, lat1), 4326)::geography,
    ST_SetSRID(ST_MakePoint(lng2, lat2), 4326)::geography
  ) / 1000.0;
$$;

-- Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE worker_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE hirer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_unlocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_actions ENABLE ROW LEVEL SECURITY;

-- Service role bypasses RLS; authenticated user policies restrict private rows.
CREATE POLICY users_self_read ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY worker_self_manage ON worker_profiles FOR ALL USING (auth.uid() = user_id);
CREATE POLICY hirer_self_manage ON hirer_profiles FOR ALL USING (auth.uid() = user_id);
CREATE POLICY wallet_self_read ON credit_wallets FOR SELECT USING (
  EXISTS (SELECT 1 FROM hirer_profiles hp WHERE hp.id = credit_wallets.hirer_id AND hp.user_id = auth.uid())
);
CREATE POLICY tx_self_read ON credit_transactions FOR SELECT USING (
  EXISTS (SELECT 1 FROM hirer_profiles hp WHERE hp.id = credit_transactions.hirer_id AND hp.user_id = auth.uid())
);
CREATE POLICY consents_self_manage ON contact_consents FOR ALL USING (auth.uid() = user_id);
