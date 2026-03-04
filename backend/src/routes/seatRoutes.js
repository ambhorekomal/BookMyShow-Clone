import { Router } from 'express';
import * as seatController from '../controllers/seatController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/:showId', optionalAuth, seatController.getSeatsByShow);
router.post('/lock', optionalAuth, seatController.lockSeats);

export default router;
