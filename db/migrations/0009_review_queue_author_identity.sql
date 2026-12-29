-- Carry the public reviewer identity on queued generated reviews.
-- Additive and idempotent: existing queue rows keep NULL until backfilled.

ALTER TABLE review_publication_queue
  ADD COLUMN IF NOT EXISTS author_name VARCHAR(150),
  ADD COLUMN IF NOT EXISTS author_masked_contact VARCHAR(150);
