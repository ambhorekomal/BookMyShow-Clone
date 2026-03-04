import { Router } from 'express';
import * as theaterController from '../controllers/theaterController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, theaterController.getTheaters);

export default router;
