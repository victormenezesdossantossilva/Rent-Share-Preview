
-- SwapStay Social Booking: durable event pipeline and anti-fraud credit foundation.
-- Additive migration: preserves existing social, marketplace, booking and Luma tables.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pgmq.list_queues() WHERE queue_name = 'swapstay_social_booking') THEN
    PERFORM pgmq.create('swapstay_social_booking');
  END IF;
END;
$$;

CREATE TABLE IF NOT EXISTS app_private.social_booking_event_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  aggregate_type text NOT NULL,
  aggregate_id uuid NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  dedupe_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error text,
  CONSTRAINT social_booking_event_type_nonempty CHECK (length(event_type) > 2)
);

CREATE INDEX IF NOT EXISTS social_booking_outbox_pending_idx
  ON app_private.social_booking_event_outbox (created_at)
  WHERE processed_at IS NULL;

CREATE TABLE IF NOT EXISTS app_private.club_offer_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id uuid NOT NULL REFERENCES public.swapstay_clubs(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  score numeric(6,5) NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 1),
  match_reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
  match_status text NOT NULL DEFAULT 'candidate'
    CHECK (match_status IN ('candidate','published','dismissed','expired')),
  calculated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (club_id, listing_id)
);
CREATE INDEX IF NOT EXISTS club_offer_matches_feed_idx
  ON app_private.club_offer_matches (club_id, match_status, score DESC, calculated_at DESC);

CREATE TABLE IF NOT EXISTS app_private.social_booking_credit_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  click_ref uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE RESTRICT,
  provider text NOT NULL,
  status text NOT NULL DEFAULT 'recorded'
    CHECK (status IN ('recorded','suspected','invalidated','converted','expired')),
  ip_hash text,
  device_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS social_booking_clicks_user_recent_idx
  ON app_private.social_booking_credit_clicks (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS social_booking_clicks_listing_recent_idx
  ON app_private.social_booking_credit_clicks (listing_id, created_at DESC);

CREATE TABLE IF NOT EXISTS app_private.social_booking_credit_conversions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  external_event_id text NOT NULL,
  click_id uuid REFERENCES app_private.social_booking_credit_clicks(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE RESTRICT,
  currency text NOT NULL DEFAULT 'BRL',
  transaction_amount numeric(14,2) NOT NULL DEFAULT 0 CHECK (transaction_amount >= 0),
  credit_amount numeric(14,4) NOT NULL DEFAULT 0 CHECK (credit_amount >= 0),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','reversed')),
  signature_verified boolean NOT NULL DEFAULT false,
  received_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (provider, external_event_id)
);
CREATE INDEX IF NOT EXISTS social_booking_conversions_user_idx
  ON app_private.social_booking_credit_conversions (user_id, received_at DESC);

CREATE TABLE IF NOT EXISTS app_private.social_booking_credit_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  conversion_id uuid REFERENCES app_private.social_booking_credit_conversions(id) ON DELETE RESTRICT,
  entry_type text NOT NULL CHECK (entry_type IN ('earned','reversal','adjustment')),
  amount numeric(14,4) NOT NULL CHECK (amount <> 0),
  idempotency_key text NOT NULL UNIQUE,
  description text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT social_booking_ledger_source_shape CHECK (
    (entry_type IN ('earned','reversal') AND conversion_id IS NOT NULL)
    OR (entry_type = 'adjustment' AND conversion_id IS NULL)
  ),
  CONSTRAINT social_booking_ledger_conversion_entry_unique UNIQUE (conversion_id, entry_type)
);
CREATE INDEX IF NOT EXISTS social_booking_credit_ledger_user_idx
  ON app_private.social_booking_credit_ledger (user_id, created_at DESC);

ALTER TABLE app_private.social_booking_event_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.club_offer_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.social_booking_credit_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.social_booking_credit_conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.social_booking_credit_ledger ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  app_private.social_booking_event_outbox,
  app_private.club_offer_matches,
  app_private.social_booking_credit_clicks,
  app_private.social_booking_credit_conversions,
  app_private.social_booking_credit_ledger
FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA app_private TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  app_private.social_booking_event_outbox,
  app_private.club_offer_matches,
  app_private.social_booking_credit_clicks,
  app_private.social_booking_credit_conversions,
  app_private.social_booking_credit_ledger
TO service_role;

CREATE OR REPLACE FUNCTION app_private.enqueue_social_booking_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
  v_event_type text;
  v_aggregate_type text;
  v_payload jsonb;
  v_dedupe_key text;
  v_outbox_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'listings' THEN
    v_id := NEW.id;
    v_aggregate_type := 'listing';
    v_event_type := CASE WHEN TG_OP = 'INSERT' THEN 'listing.created' ELSE 'listing.updated' END;
    v_payload := jsonb_build_object(
      'listing_id', NEW.id,
      'owner_id', NEW.owner_id,
      'resort_id', NEW.resort_id,
      'listing_type', NEW.listing_type,
      'status', NEW.status,
      'location', NEW.location,
      'available_from', NEW.available_from,
      'available_to', NEW.available_to,
      'max_guests', NEW.max_guests
    );
  ELSIF TG_TABLE_NAME = 'posts' THEN
    v_id := NEW.id;
    v_aggregate_type := 'post';
    v_event_type := 'post.created';
    v_payload := jsonb_build_object(
      'post_id', NEW.id,
      'author_id', NEW.author_id,
      'club_id', NEW.club_id,
      'resort_id', NEW.resort_id,
      'visibility', NEW.visibility,
      'created_at', NEW.created_at
    );
  ELSIF TG_TABLE_NAME = 'weeks' THEN
    v_id := NEW.id;
    v_aggregate_type := 'week';
    v_event_type := 'week.updated';
    v_payload := jsonb_build_object(
      'week_id', NEW.id,
      'ownership_id', NEW.ownership_id,
      'status', NEW.status,
      'start_date', NEW.start_date,
      'end_date', NEW.end_date
    );
  ELSE
    RAISE EXCEPTION 'Unsupported Social Booking event source: %', TG_TABLE_NAME;
  END IF;

  v_dedupe_key := TG_TABLE_NAME || ':' || v_id::text || ':' || TG_OP || ':' || txid_current()::text;

  INSERT INTO app_private.social_booking_event_outbox
    (event_type, aggregate_type, aggregate_id, payload, dedupe_key)
  VALUES
    (v_event_type, v_aggregate_type, v_id, v_payload, v_dedupe_key)
  ON CONFLICT (dedupe_key) DO NOTHING
  RETURNING id INTO v_outbox_id;

  IF v_outbox_id IS NOT NULL THEN
    PERFORM pgmq.send('swapstay_social_booking', jsonb_build_object('outbox_id', v_outbox_id));
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION app_private.enqueue_social_booking_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS social_booking_listing_event ON public.listings;
CREATE TRIGGER social_booking_listing_event
AFTER INSERT OR UPDATE ON public.listings
FOR EACH ROW EXECUTE FUNCTION app_private.enqueue_social_booking_change();

DROP TRIGGER IF EXISTS social_booking_post_event ON public.posts;
CREATE TRIGGER social_booking_post_event
AFTER INSERT ON public.posts
FOR EACH ROW EXECUTE FUNCTION app_private.enqueue_social_booking_change();

DROP TRIGGER IF EXISTS social_booking_week_event ON public.weeks;
CREATE TRIGGER social_booking_week_event
AFTER UPDATE OF status, start_date, end_date ON public.weeks
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status OR OLD.start_date IS DISTINCT FROM NEW.start_date OR OLD.end_date IS DISTINCT FROM NEW.end_date)
EXECUTE FUNCTION app_private.enqueue_social_booking_change();

CREATE OR REPLACE FUNCTION app_private.validate_social_booking_credit_entry()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_status text;
  v_signature_verified boolean;
  v_credit_amount numeric(14,4);
  v_earned_amount numeric(14,4);
BEGIN
  IF NEW.entry_type IN ('earned','reversal') THEN
    SELECT c.user_id, c.status, c.signature_verified, c.credit_amount
      INTO v_user_id, v_status, v_signature_verified, v_credit_amount
    FROM app_private.social_booking_credit_conversions c
    WHERE c.id = NEW.conversion_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Credit conversion does not exist';
    END IF;
    IF v_user_id <> NEW.user_id THEN
      RAISE EXCEPTION 'Credit ledger user does not match conversion owner';
    END IF;
    IF v_status <> 'approved' OR v_signature_verified IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Only approved, signature-verified conversions can affect credits';
    END IF;

    IF NEW.entry_type = 'earned' THEN
      IF NEW.amount <= 0 OR NEW.amount <> v_credit_amount THEN
        RAISE EXCEPTION 'Earned credit amount must equal the approved conversion credit amount';
      END IF;
    ELSE
      SELECT l.amount INTO v_earned_amount
      FROM app_private.social_booking_credit_ledger l
      WHERE l.conversion_id = NEW.conversion_id AND l.entry_type = 'earned';
      IF NOT FOUND OR NEW.amount >= 0 OR NEW.amount <> -v_earned_amount THEN
        RAISE EXCEPTION 'A reversal must exactly compensate an existing earned entry';
      END IF;
    END IF;
  ELSE
    IF NEW.metadata->>'reason' IS NULL OR length(trim(NEW.metadata->>'reason')) < 8 THEN
      RAISE EXCEPTION 'Manual credit adjustments require an auditable reason';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION app_private.validate_social_booking_credit_entry() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER social_booking_credit_entry_guard
BEFORE INSERT ON app_private.social_booking_credit_ledger
FOR EACH ROW EXECUTE FUNCTION app_private.validate_social_booking_credit_entry();

CREATE OR REPLACE FUNCTION app_private.prevent_social_booking_ledger_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'Credit ledger is immutable; use a compensating entry';
END;
$$;
REVOKE ALL ON FUNCTION app_private.prevent_social_booking_ledger_mutation() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER social_booking_credit_ledger_immutable
BEFORE UPDATE OR DELETE ON app_private.social_booking_credit_ledger
FOR EACH ROW EXECUTE FUNCTION app_private.prevent_social_booking_ledger_mutation();
