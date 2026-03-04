/*
  # Create Atomic Seat Locking Function

  ## Overview
  This migration creates the core database function that handles concurrent seat locking
  using SELECT FOR UPDATE to prevent race conditions.

  ## New Functions
  
  ### `lock_seats_atomic`
  Atomically locks multiple seats for a user session using row-level locking
  - Uses SELECT FOR UPDATE to lock seat rows
  - Only locks seats that are currently 'available' or expired locks
  - Updates seat status to 'locked' with expiration timestamp
  - Returns list of successfully locked seats
  
  ## How It Prevents Race Conditions
  
  When 50 users try to lock the same seat simultaneously:
  1. Each request calls this function within a transaction
  2. SELECT FOR UPDATE locks the seat row - only one transaction proceeds
  3. Other 49 transactions wait for the lock to be released
  4. First transaction checks if seat is available and updates to 'locked'
  5. When lock releases, next transaction sees seat is no longer available
  6. Only the first user successfully locks the seat
  
  ## Important Notes
  - This function MUST be called within a transaction for proper isolation
  - Locks are automatically released when the transaction commits/rolls back
  - Lock expiration is checked to handle abandoned sessions
*/

-- Function to atomically lock seats using SELECT FOR UPDATE
CREATE OR REPLACE FUNCTION lock_seats_atomic(
  seat_ids uuid[],
  session_id uuid,
  locked_at_time timestamptz,
  lock_expires_at_time timestamptz
)
RETURNS TABLE(seat_id uuid, seat_number text, row_label text) AS $$
DECLARE
  seat_record RECORD;
  locked_seats uuid[] := '{}';
BEGIN
  FOR seat_record IN
    SELECT id, seat_number, row_label, status, lock_expires_at
    FROM seats
    WHERE id = ANY(seat_ids)
    FOR UPDATE
  LOOP
    IF seat_record.status = 'available' OR 
       (seat_record.status = 'locked' AND seat_record.lock_expires_at < NOW()) THEN
      
      UPDATE seats
      SET 
        status = 'locked',
        locked_by = session_id,
        locked_at = locked_at_time,
        lock_expires_at = lock_expires_at_time
      WHERE id = seat_record.id;
      
      locked_seats := array_append(locked_seats, seat_record.id);
      
      RETURN QUERY SELECT seat_record.id, seat_record.seat_number, seat_record.row_label;
    END IF;
  END LOOP;
  
  IF array_length(locked_seats, 1) IS NULL OR array_length(locked_seats, 1) = 0 THEN
    RAISE EXCEPTION 'No seats could be locked. They may already be booked or locked by another user.';
  END IF;
  
  RETURN;
END;
$$ LANGUAGE plpgsql;
