import pool from '../config/database.js';

function generateBookingCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Confirm booking: verify seats are still locked by this owner, then mark booked and create booking records.
 * If payment fails, caller should release locks (set seats back to available).
 */
export async function confirmBooking({ seatIds, lockOwnerId, showId, userEmail, userPhone, userId, amountPaid }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: seatRows } = await client.query(
      `SELECT id, status, locked_by, lock_expires_at FROM seats WHERE id = ANY($1::uuid[]) FOR UPDATE`,
      [seatIds]
    );

    const now = new Date();
    const invalid = seatRows.filter(
      (s) =>
        (s.status !== 'locked' && s.status !== 'partially_reserved') ||
        s.locked_by !== lockOwnerId ||
        new Date(s.lock_expires_at) < now
    );
    if (invalid.length > 0) {
      await client.query('ROLLBACK');
      throw new Error('Some seats are no longer locked for this session');
    }

    await client.query(
      `UPDATE seats SET status = 'booked', locked_by = NULL, locked_at = NULL, lock_expires_at = NULL WHERE id = ANY($1::uuid[])`,
      [seatIds]
    );

    const bookings = [];
    const amountPerSeat = amountPaid / seatIds.length;
    for (const seatId of seatIds) {
      const bookingCode = generateBookingCode();
      const { rows } = await client.query(
        `INSERT INTO bookings (show_id, seat_id, user_email, user_phone, booking_code, payment_status, amount_paid, user_id)
         VALUES ($1, $2, $3, $4, $5, 'completed', $6, $7)
         RETURNING *`,
        [showId, seatId, userEmail, userPhone, bookingCode, amountPerSeat, userId || null]
      );
      bookings.push(rows[0]);
    }

    await client.query('COMMIT');
    return bookings;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Get bookings for a user (by user_id or email).
 */
export async function getBookingsByUser(userId) {
  const { rows } = await pool.query(
    `SELECT b.*, s.show_date, s.show_time, s.price, m.title as movie_title, t.name as theater_name
     FROM bookings b
     JOIN shows s ON s.id = b.show_id
     JOIN movies m ON m.id = s.movie_id
     JOIN theaters t ON t.id = s.theater_id
     WHERE b.user_id = $1
     ORDER BY b.booked_at DESC`,
    [userId]
  );
  return rows;
}

/**
 * Get all bookings (admin).
 */
export async function getAllBookings() {
  const { rows } = await pool.query(
    `SELECT b.id, b.show_id, b.seat_id, b.user_email, b.user_phone, b.booking_code, b.payment_status, b.amount_paid, b.booked_at, b.created_at, b.user_id,
            s.show_date, s.show_time, s.price, m.title as movie_title, t.name as theater_name, st.seat_number
     FROM bookings b
     JOIN shows s ON s.id = b.show_id
     JOIN movies m ON m.id = s.movie_id
     JOIN theaters t ON t.id = s.theater_id
     JOIN seats st ON st.id = b.seat_id
     ORDER BY b.booked_at DESC`
  );
  return rows;
}
