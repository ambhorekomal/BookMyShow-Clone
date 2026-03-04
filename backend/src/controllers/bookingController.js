import * as bookingService from '../services/bookingService.js';
import * as paymentService from '../services/paymentService.js';
import * as seatManagementService from '../services/seatManagementService.js';

export async function startPayment(req, res) {
  try {
    const { seatIds, lockOwnerId, sessionId } = req.body;
    const ownerId = lockOwnerId || sessionId || req.user?.id;
    if (!ownerId || !seatIds?.length) {
      return res.status(400).json({ error: 'seatIds and lockOwnerId/sessionId required' });
    }
    await seatManagementService.setSeatsPartiallyReserved(seatIds, ownerId);
    return res.json({ success: true, message: 'Seats marked as partially reserved' });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function releaseSeats(req, res) {
  try {
    const { seatIds, lockOwnerId, sessionId } = req.body;
    const ownerId = lockOwnerId || sessionId || req.user?.id;
    if (!ownerId || !seatIds?.length) {
      return res.status(400).json({ error: 'seatIds and lockOwnerId/sessionId required' });
    }
    await seatManagementService.releaseSeats(seatIds, ownerId);
    return res.json({ success: true });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function lockSeat(req, res) {
  try {
    const { seatIds } = req.body;
    const lockOwnerId = req.body.lockOwnerId || req.body.sessionId || req.user?.id;
    if (!lockOwnerId || !seatIds?.length) {
      return res.status(400).json({ error: 'seatIds and lockOwnerId/sessionId required' });
    }
    const result = await seatManagementService.lockSeats(seatIds, lockOwnerId);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function confirmBooking(req, res) {
  try {
    const { seatIds, lockOwnerId, sessionId, showId, userEmail, userPhone, amountPaid } = req.body;
    const ownerId = lockOwnerId || sessionId || req.user?.id;
    if (!ownerId || !seatIds?.length || !showId || !userEmail || !userPhone) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const bookings = await bookingService.confirmBooking({
      seatIds,
      lockOwnerId: ownerId,
      showId,
      userEmail,
      userPhone,
      userId: req.user?.id || null,
      amountPaid: amountPaid || 0,
    });

    // Payment is already processed by the frontend (fake gateway) before calling confirm.
    return res.json({ success: true, bookings });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function getMyBookings(req, res) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const bookings = await bookingService.getBookingsByUser(req.user.id);
    return res.json(bookings);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function getAllBookings(req, res) {
  try {
    const bookings = await bookingService.getAllBookings();
    return res.json(bookings);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
