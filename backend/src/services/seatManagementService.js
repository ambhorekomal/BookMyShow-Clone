import pool from '../config/database.js';

const LOCK_DURATION_MINUTES = 5;

/**
 * Get all seats for a show.
 */
export async function getSeatsByShowId(showId) {
  const { rows } = await pool.query(
    `SELECT * FROM seats WHERE show_id = $1 ORDER BY row_label, seat_index`,
    [showId]
  );
  return rows;
}

/**
 * SEAT LOCKING ALGORITHM (Concurrency Control)
 *
 * Prevents race conditions when many users try to book the same seat using
 * database transactions and row-level locking (SELECT FOR UPDATE).
 *
 * Lifecycle: available → locked → booked
 *
 * 1. BEGIN TRANSACTION - Start an isolated transaction.
 * 2. SELECT ... FOR UPDATE - Acquire exclusive row lock on each seat row.
 *    Other transactions trying to lock the same row will block until we COMMIT or ROLLBACK.
 * 3. Check status: only lock if status = 'available' OR (status = 'locked' AND lock_expires_at < NOW()).
 * 4. UPDATE seat to status = 'locked', set locked_by (user/session id), locked_at, lock_expires_at.
 * 5. COMMIT - Release locks. Only one transaction can succeed per seat; others see status no longer available.
 *
 * When 50 concurrent requests try to lock the same seat:
 * - All 50 enter the transaction and try SELECT FOR UPDATE.
 * - Only the first gets the lock; the other 49 block.
 * - First transaction updates seat to 'locked' and commits.
 * - Next 49 get the lock one by one, but see status = 'locked' (and not expired), so they do not update.
 * - We return "Seat already booked/locked" for those 49.
 *
 * We use the existing lock_seats_atomic RPC which runs in a single transaction with FOR UPDATE.
 */
export async function lockSeats(seatIds, lockOwnerId) {
  if (!seatIds || seatIds.length === 0) {
    throw new Error('Seat IDs are required');
  }

  const lockedAt = new Date();
  const lockExpiresAt = new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000);

  const client = await pool.connect();
  try {
    // Run the atomic lock function inside a transaction so that the RPC's FOR UPDATE is committed atomically.
    await client.query('BEGIN');

    const { rows, rowCount } = await client.query(
      `SELECT * FROM lock_seats_atomic($1::uuid[], $2::uuid, $3::timestamptz, $4::timestamptz)`,
      [seatIds, lockOwnerId, lockedAt, lockExpiresAt]
    );

    await client.query('COMMIT');

    return {
      lockedSeats: rows,
      expiresAt: lockExpiresAt.toISOString(),
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Mark seats as partially_reserved when user starts payment (same owner, still under lock_expires_at).
 * Uses transaction + FOR UPDATE so only one flow can move locked → partially_reserved.
 */
export async function setSeatsPartiallyReserved(seatIds, lockOwnerId) {
  if (!seatIds?.length || !lockOwnerId) {
    throw new Error('seatIds and lockOwnerId are required');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `SELECT id, status, locked_by, lock_expires_at FROM seats WHERE id = ANY($1::uuid[]) FOR UPDATE`,
      [seatIds]
    );
    const now = new Date();
    const invalid = rows.filter(
      (s) =>
        s.status !== 'locked' ||
        s.locked_by !== lockOwnerId ||
        new Date(s.lock_expires_at) < now
    );
    if (invalid.length > 0) {
      await client.query('ROLLBACK');
      throw new Error('Seats are not locked by this session or lock expired');
    }

    await client.query(
      `UPDATE seats SET status = 'partially_reserved' WHERE id = ANY($1::uuid[])`,
      [seatIds]
    );
    await client.query('COMMIT');
    return { success: true };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Release seats (payment failed or user cancelled). Sets status back to available.
 * Only allowed if seats are locked or partially_reserved by this owner.
 */
export async function releaseSeats(seatIds, lockOwnerId) {
  if (!seatIds?.length || !lockOwnerId) {
    throw new Error('seatIds and lockOwnerId are required');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `SELECT id, status, locked_by FROM seats WHERE id = ANY($1::uuid[]) FOR UPDATE`,
      [seatIds]
    );
    const invalid = rows.filter(
      (s) =>
        (s.status !== 'locked' && s.status !== 'partially_reserved') ||
        s.locked_by !== lockOwnerId
    );
    if (invalid.length > 0) {
      await client.query('ROLLBACK');
      throw new Error('Seats cannot be released (not locked/partially_reserved by this session)');
    }

    await client.query(
      `UPDATE seats SET status = 'available', locked_by = NULL, locked_at = NULL, lock_expires_at = NULL WHERE id = ANY($1::uuid[])`,
      [seatIds]
    );
    await client.query('COMMIT');
    return { success: true };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Release expired locks (called by cron). Locked or partially_reserved seats past lock_expires_at → available.
 */
export async function releaseExpiredLocks() {
  const { rows } = await pool.query(
    `UPDATE seats
     SET status = 'available', locked_by = NULL, locked_at = NULL, lock_expires_at = NULL
     WHERE status IN ('locked', 'partially_reserved') AND lock_expires_at < NOW()
     RETURNING id, seat_number, show_id`
  );
  return rows;
}

/**
 * Create seats for a show (admin). If seats already exist, skip or replace per requirement.
 */
export async function createSeatsForShow(showId, layout) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rowCount } = await client.query('SELECT 1 FROM seats WHERE show_id = $1 LIMIT 1', [showId]);
    if (rowCount > 0) {
      await client.query('ROLLBACK');
      throw new Error('Seats already exist for this show');
    }

    const seatsPerRow = layout?.seats_per_row ?? 10;
    const totalSeats = layout?.total_seats ?? 50;
    const totalRows = Math.ceil(totalSeats / seatsPerRow);

    for (let r = 0; r < totalRows; r++) {
      const rowLabel = String.fromCharCode(65 + r);
      const countInRow = Math.min(seatsPerRow, totalSeats - r * seatsPerRow);
      for (let s = 1; s <= countInRow; s++) {
        const seatNumber = `${rowLabel}${s}`;
        await client.query(
          `INSERT INTO seats (show_id, seat_number, row_label, seat_index, status)
           VALUES ($1, $2, $3, $4, 'available')`,
          [showId, seatNumber, rowLabel, s]
        );
      }
    }

    await client.query('COMMIT');
    return { success: true, totalSeats: totalRows * seatsPerRow };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
