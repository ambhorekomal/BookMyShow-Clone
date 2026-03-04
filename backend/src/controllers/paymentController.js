import * as paymentService from '../services/paymentService.js';

export async function processPayment(req, res) {
  try {
    const { amount, bookingIds, paymentReference, cardNumber, expiry, cvv, cardholderName } = req.body;
    const result = await paymentService.processPayment({
      userId: req.user?.id || null,
      amount,
      bookingIds,
      paymentReference,
      cardNumber,
      expiry,
      cvv,
      cardholderName,
    });
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
}
