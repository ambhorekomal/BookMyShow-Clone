/*
  # Add partially_reserved seat status

  When a user starts payment, seats move from 'locked' to 'partially_reserved'.
  Lifecycle: available → locked → partially_reserved → booked (or back to available on failure/expiry).
  Concurrency: still enforced via row-level locking (SELECT FOR UPDATE); no Redis.
*/

-- Drop existing check constraint (Postgres names it seats_status_check)
ALTER TABLE seats DROP CONSTRAINT IF EXISTS seats_status_check;

-- Allow status: available | locked | partially_reserved | booked
ALTER TABLE seats ADD CONSTRAINT seats_status_check
  CHECK (status IN ('available', 'locked', 'partially_reserved', 'booked'));

-- Index for cron: release expired locked or partially_reserved seats
CREATE INDEX IF NOT EXISTS idx_seats_lock_expiry_partial
  ON seats(lock_expires_at) WHERE status IN ('locked', 'partially_reserved');
