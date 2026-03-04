import { Router } from 'express';
import * as movieController from '../controllers/movieController.js';
import * as showController from '../controllers/showController.js';
import * as seatController from '../controllers/seatController.js';
import * as bookingController from '../controllers/bookingController.js';
import * as theaterController from '../controllers/theaterController.js';
import * as cityController from '../controllers/cityController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.use(requireAdmin());

router.get('/cities', cityController.getCities);
router.post('/add-city', cityController.addCity);
router.post('/add-movie', movieController.addMovie);
router.post('/create-theater', theaterController.createTheater);
router.post('/create-show', showController.createShow);
router.post('/create-seats/:showId', seatController.createSeats);
router.get('/shows', showController.getAllShows);
router.get('/bookings', bookingController.getAllBookings);
router.delete('/cancel-show/:showId', showController.cancelShow);

export default router;
