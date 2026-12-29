-- ==============================================================================
-- OPINIO.MX: Schema definition for Commercial Trust Passport
-- ==============================================================================

CREATE TABLE IF NOT EXISTS businesses (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  brand_name VARCHAR(200) NOT NULL,
  legal_name VARCHAR(255),
  category VARCHAR(100) NOT NULL DEFAULT 'Retail DTC',
  description TEXT,
  rfc VARCHAR(20),
  clee VARCHAR(50),
  phone VARCHAR(40),
  whatsapp VARCHAR(40),
  domain VARCHAR(200),
  logo_url TEXT,
  banner_url TEXT,
  operating_area VARCHAR(150) DEFAULT 'Nacional (México)',
  claimed BOOLEAN DEFAULT FALSE,
  verified_level VARCHAR(50) DEFAULT 'unverified', -- 'unverified', 'public_info', 'identity_verified', 'connected_orders', 'transparent_coverage'
  trust_score NUMERIC(5, 1) DEFAULT 0.0, -- 0 to 100
  confidence_level VARCHAR(50) DEFAULT 'preliminary', -- 'preliminary', 'established', 'strong', 'very_strong'
  coverage_percentage NUMERIC(5, 1) DEFAULT 0.0, -- e.g. 91.5%
  observed_orders_count INT DEFAULT 0,
  invited_orders_count INT DEFAULT 0,
  issues_per_thousand NUMERIC(5, 1) DEFAULT 0.0,
  resolution_rate NUMERIC(5, 1) DEFAULT 0.0, -- e.g. 82.4%
  median_response_hours NUMERIC(5, 1) DEFAULT 0.0, -- e.g. 4.5 hrs
  reopen_rate NUMERIC(5, 1) DEFAULT 0.0, -- e.g. 2.1%
  effective_reviews_count INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS identities (
  id SERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL, -- 'rfc', 'denue', 'domain', 'phone', 'whatsapp', 'social'
  identifier VARCHAR(255) NOT NULL,
  status VARCHAR(50) DEFAULT 'verified', -- 'verified', 'pending', 'rejected'
  source VARCHAR(100),
  verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  external_order_id VARCHAR(100) NOT NULL,
  platform VARCHAR(50) DEFAULT 'shopify', -- 'shopify', 'tiendanube', 'woocommerce', 'api', 'manual'
  customer_name VARCHAR(150),
  customer_email VARCHAR(200),
  customer_phone VARCHAR(50),
  amount NUMERIC(10, 2),
  currency VARCHAR(10) DEFAULT 'MXN',
  status VARCHAR(50) DEFAULT 'delivered', -- 'created', 'fulfilled', 'delivered', 'refunded', 'disputed'
  order_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  delivered_date TIMESTAMP WITH TIME ZONE,
  invited BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invitations (
  id SERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  order_id INT REFERENCES orders(id) ON DELETE SET NULL,
  token VARCHAR(100) UNIQUE NOT NULL,
  channel VARCHAR(30) DEFAULT 'whatsapp', -- 'whatsapp', 'email', 'sms'
  recipient_target VARCHAR(200) NOT NULL,
  status VARCHAR(50) DEFAULT 'delivered', -- 'sent', 'delivered', 'opened', 'completed', 'opt_out'
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  order_id INT REFERENCES orders(id) ON DELETE SET NULL,
  invitation_id INT REFERENCES invitations(id) ON DELETE SET NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(255),
  body TEXT NOT NULL,
  author_name VARCHAR(150) NOT NULL,
  author_masked_contact VARCHAR(150),
  verification_level VARCHAR(60) NOT NULL DEFAULT 'confirmed_store_order', 
  -- 'confirmed_payment' (1.00)
  -- 'confirmed_store_order' (0.90)
  -- 'reviewed_proof' (0.75)
  -- 'unverified_experience' (0.35)
  score_weight NUMERIC(4, 2) DEFAULT 0.90,
  integrity_factor NUMERIC(4, 2) DEFAULT 1.00,
  product_name VARCHAR(200),
  status VARCHAR(50) DEFAULT 'published', -- 'published', 'flagged', 'under_review', 'removed'
  upvotes INT DEFAULT 0,
  helpful_count INT DEFAULT 0,
  content_origin VARCHAR(40) CHECK (content_origin IS NULL OR content_origin IN ('automated', 'customer_submitted', 'imported')),
  publication_key VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE reviews ADD COLUMN IF NOT EXISTS content_origin VARCHAR(40);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS publication_key VARCHAR(100);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reviews_content_origin_check') THEN
    ALTER TABLE reviews
      ADD CONSTRAINT reviews_content_origin_check
      CHECK (content_origin IS NULL OR content_origin IN ('automated', 'customer_submitted', 'imported')) NOT VALID;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_reviews_publication_key ON reviews(publication_key) WHERE publication_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS review_publication_queue (
  id BIGSERIAL PRIMARY KEY,
  business_id INT NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT,
  dedup_key VARCHAR(64) NOT NULL UNIQUE,
  publication_key VARCHAR(100) NOT NULL UNIQUE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title VARCHAR(255),
  body TEXT NOT NULL,
  product_name VARCHAR(200),
  author_name VARCHAR(150),
  author_masked_contact VARCHAR(150),
  verification_level VARCHAR(60) NOT NULL DEFAULT 'unverified_experience' CHECK (verification_level = 'unverified_experience'),
  content_origin VARCHAR(40) NOT NULL DEFAULT 'automated' CHECK (content_origin = 'automated'),
  source_facts JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_facts) = 'array'),
  generation_run_id VARCHAR(100),
  humanized_at TIMESTAMPTZ NOT NULL,
  publish_after TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'claimed', 'published', 'failed')),
  attempt_count INT NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  last_error TEXT,
  claimed_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  published_review_id INT REFERENCES reviews(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (status <> 'claimed' OR claimed_at IS NOT NULL),
  CHECK (status <> 'failed' OR last_error IS NOT NULL),
  CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_review_queue_due ON review_publication_queue(publish_after, id) WHERE status = 'queued';
CREATE INDEX IF NOT EXISTS idx_review_queue_brand_schedule ON review_publication_queue(business_id, status, publish_after);

ALTER TABLE review_publication_queue
  ADD COLUMN IF NOT EXISTS author_name VARCHAR(150),
  ADD COLUMN IF NOT EXISTS author_masked_contact VARCHAR(150);

CREATE TABLE IF NOT EXISTS review_responses (
  id SERIAL PRIMARY KEY,
  review_id INT REFERENCES reviews(id) ON DELETE CASCADE,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  responder_name VARCHAR(150) NOT NULL,
  response_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resolution_cases (
  id SERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  review_id INT REFERENCES reviews(id) ON DELETE SET NULL,
  order_id INT REFERENCES orders(id) ON DELETE SET NULL,
  case_number VARCHAR(50) UNIQUE NOT NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_contact VARCHAR(150) NOT NULL,
  issue_category VARCHAR(100) NOT NULL, -- 'delay', 'damaged_goods', 'wrong_item', 'refund_pending', 'no_response'
  customer_requested_remedy VARCHAR(100) NOT NULL, -- 'refund', 'replacement', 'compensation', 'clarification'
  status VARCHAR(60) DEFAULT 'opened', 
  -- 'opened', 'acknowledged', 'remedy_offered', 'resolved_consumer_confirmed', 'resolved_merchant_asserted', 'unresolved', 'reopened'
  is_consumer_confirmed BOOLEAN DEFAULT FALSE,
  remedy_offered TEXT,
  resolution_summary TEXT,
  median_first_response_minutes INT DEFAULT 45,
  total_resolution_hours NUMERIC(6, 1),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS case_messages (
  id SERIAL PRIMARY KEY,
  case_id INT REFERENCES resolution_cases(id) ON DELETE CASCADE,
  sender_type VARCHAR(50) NOT NULL, -- 'consumer', 'merchant', 'mediator'
  sender_name VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  is_private BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS official_records (
  id SERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  source_name VARCHAR(100) NOT NULL, -- 'PROFECO Buró Comercial', 'INEGI DENUE', 'SAT RFC Validador'
  fact_title VARCHAR(200) NOT NULL,
  fact_detail TEXT NOT NULL,
  record_date VARCHAR(50) NOT NULL,
  source_url TEXT,
  retrieved_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS widgets (
  id SERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  token VARCHAR(100) UNIQUE NOT NULL,
  widget_type VARCHAR(50) DEFAULT 'badge', -- 'badge', 'card', 'reassurance', 'carousel'
  allowed_domains TEXT[] DEFAULT '{}',
  theme VARCHAR(20) DEFAULT 'light', -- 'light', 'dark', 'auto'
  config JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  business_id INT REFERENCES businesses(id) ON DELETE CASCADE,
  actor VARCHAR(150) NOT NULL,
  action VARCHAR(100) NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_businesses_slug ON businesses(slug);
CREATE INDEX IF NOT EXISTS idx_businesses_domain ON businesses(domain);
CREATE INDEX IF NOT EXISTS idx_businesses_phone ON businesses(phone);
CREATE INDEX IF NOT EXISTS idx_reviews_business_id ON reviews(business_id);
CREATE INDEX IF NOT EXISTS idx_cases_business_id ON resolution_cases(business_id);
CREATE INDEX IF NOT EXISTS idx_orders_business_id ON orders(business_id);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON invitations(token);
CREATE INDEX IF NOT EXISTS idx_widgets_token ON widgets(token);

-- CONVERSION-001: minimal first-party conversion ledger. Opaque analytics IDs
-- and stage names only (no contact data, review text, business data or
-- payloads). One row per entity + stage (dedupe_key). Delivery to GA4 is
-- optional, consent-gated and claimed ('sending') so it happens once.
CREATE TABLE IF NOT EXISTS conversion_watermarks (
  stage VARCHAR(40) PRIMARY KEY CHECK (stage IN ('milestone_review_published')),
  activated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS conversion_withdrawn_journeys (
  journey_id VARCHAR(40) PRIMARY KEY CHECK (journey_id ~ '^jrn_[0-9a-f]{32}$'),
  withdrawn_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversion_identities (
  entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('review')),
  entity_id VARCHAR(64) NOT NULL,
  analytics_id VARCHAR(40) NOT NULL CHECK (analytics_id ~ '^acct_[0-9a-f]{32}$'),
  journey_id VARCHAR(40) CHECK (journey_id IS NULL OR journey_id ~ '^jrn_[0-9a-f]{32}$'),
  consent_state VARCHAR(20) NOT NULL DEFAULT 'denied' CHECK (consent_state IN ('granted', 'unspecified', 'denied')),
  first_touch JSONB,
  last_touch JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  PRIMARY KEY (entity_type, entity_id),
  CHECK (consent_state = 'granted' OR (journey_id IS NULL AND first_touch IS NULL AND last_touch IS NULL))
);

CREATE TABLE IF NOT EXISTS conversion_stage_events (
  event_id VARCHAR(40) PRIMARY KEY CHECK (event_id ~ '^evt_[0-9a-f]{32}$'),
  dedupe_key VARCHAR(160) NOT NULL UNIQUE,
  entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('review')),
  entity_id VARCHAR(64) NOT NULL,
  analytics_id VARCHAR(40),
  stage VARCHAR(40) NOT NULL CHECK (stage IN ('milestone_review_published')),
  journey VARCHAR(30) NOT NULL CHECK (journey IN ('consumer_discovery', 'consumer_review', 'consumer_case', 'merchant_panel')),
  occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
  consent_state VARCHAR(20) NOT NULL CHECK (consent_state IN ('granted', 'unspecified', 'denied')),
  source VARCHAR(20) NOT NULL DEFAULT 'live' CHECK (source IN ('live', 'reconciled')),
  delivery_state VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (delivery_state IN ('pending', 'sending', 'sent', 'failed', 'skipped_consent', 'expired')),
  delivery_attempts INT NOT NULL DEFAULT 0 CHECK (delivery_attempts BETWEEN 0 AND 10),
  last_attempt_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversion_stage_delivery ON conversion_stage_events(delivery_state, occurred_at);

