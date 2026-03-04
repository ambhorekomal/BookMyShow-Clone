import { Router } from 'express';
import * as bookingController from '../controllers/bookingController.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.post('/lock-seat', optionalAuth, bookingController.lockSeat);
router.post('/start-payment', optionalAuth, bookingController.startPayment);
router.post('/release-seats', optionalAuth, bookingController.releaseSeats);
router.post('/confirm', optionalAuth, bookingController.confirmBooking);
router.get('/my-bookings', requireAuth, bookingController.getMyBookings);

export default router;
