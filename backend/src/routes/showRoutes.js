import { Router } from 'express';
import * as showController from '../controllers/showController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/:movieId', optionalAuth, showController.getShowsByMovie);

export default router;
