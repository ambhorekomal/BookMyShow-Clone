import { Router } from 'express';
import * as paymentController from '../controllers/paymentController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.post('/process', optionalAuth, paymentController.processPayment);

export default router;
