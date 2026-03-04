/*
  Fix: "column reference seat_number is ambiguous" in lock_seats_atomic.
  The RETURNS TABLE(seat_number text) makes "seat_number" ambiguous when used
  in RETURN QUERY SELECT seat_record.seat_number. Use an alias so the SELECT
  list doesn't conflict with the return column name.
*/

CREATE OR REPLACE FUNCTION lock_seats_atomic(
  seat_ids uuid[],
  session_id uuid,
  locked_at_time timestamptz,
  lock_expires_at_time timestamptz
)
RETURNS TABLE(seat_id uuid, seat_number text, row_label text) AS $$
DECLARE
  r RECORD;
  out_id uuid;
  out_seat_number text;
  out_row_label text;
  locked_seats uuid[] := '{}';
BEGIN
  FOR r IN
    SELECT s.id, s.seat_number AS sn, s.row_label AS rl, s.status, s.lock_expires_at
    FROM seats s
    WHERE s.id = ANY(seat_ids)
    FOR UPDATE
  LOOP
    IF r.status = 'available' OR 
       (r.status = 'locked' AND r.lock_expires_at < NOW()) THEN
      
      UPDATE seats
      SET 
        status = 'locked',
        locked_by = session_id,
        locked_at = locked_at_time,
        lock_expires_at = lock_expires_at_time
      WHERE id = r.id;
      
      locked_seats := array_append(locked_seats, r.id);
      out_id := r.id;
      out_seat_number := r.sn;
      out_row_label := r.rl;
      RETURN QUERY SELECT out_id, out_seat_number, out_row_label;
    END IF;
  END LOOP;
  
  IF array_length(locked_seats, 1) IS NULL OR array_length(locked_seats, 1) = 0 THEN
    RAISE EXCEPTION 'No seats could be locked. They may already be booked or locked by another user.';
  END IF;
  
  RETURN;
END;
$$ LANGUAGE plpgsql;
