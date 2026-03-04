import pool from '../config/database.js';

/**
 * Fake payment gateway: validates card format and simulates success/failure.
 * - Card number 4000000000000002 or ending in 2 (last digit) = declined for testing.
 * - Otherwise success. No real charges. Uses DB transaction for audit.
 */
function validateCard(cardNumber, expiry, cvv) {
  const digits = String(cardNumber || '').replace(/\s/g, '');
  if (!digits || !/^\d{13,19}$/.test(digits)) {
    return { valid: false, error: 'Invalid card number (use 13–19 digits)' };
  }
  if (!expiry || !/^\d{2}\/\d{2}$/.test(String(expiry).trim())) {
    return { valid: false, error: 'Invalid expiry (use MM/YY)' };
  }
  if (!cvv || !/^\d{3,4}$/.test(String(cvv).trim())) {
    return { valid: false, error: 'Invalid CVV (3 or 4 digits)' };
  }
  return { valid: true };
}

/**
 * Process payment via fake gateway: validate card, then create transaction record.
 * Returns { success, transactionId, paymentReference } or { success: false, error }.
 */
export async function processPayment({ userId, bookingIds, amount, paymentReference, cardNumber, expiry, cvv, cardholderName }) {
  const validation = validateCard(cardNumber, expiry, cvv);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const digits = String(cardNumber).replace(/\s/g, '');
  // Test card: force decline for testing (last digit 2 or specific test number)
  const declined = digits === '4000000000000002' || digits.slice(-1) === '2';

  if (declined) {
    return {
      success: false,
      error: 'Card declined. Use a different card (test: avoid numbers ending in 2).',
    };
  }

  const ref = paymentReference || `DEMO-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const status = 'completed';
  const { rows } = await pool.query(
    `INSERT INTO transactions (user_id, amount, status, payment_reference)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [userId || null, amount, status, ref]
  );
  const tx = rows[0];

  if (bookingIds && bookingIds.length > 0) {
    await pool.query(
      `UPDATE transactions SET booking_id = $1 WHERE id = $2`,
      [bookingIds[0], tx.id]
    );
  }

  return {
    success: true,
    transactionId: tx.id,
    paymentReference: ref,
    status,
  };
}

export async function getTransactionsByUser(userId) {
  const { rows } = await pool.query(
    'SELECT * FROM transactions WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return rows;
}
