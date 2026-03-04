import { Router } from 'express';
import * as movieController from '../controllers/movieController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, movieController.getMovies);

export default router;
