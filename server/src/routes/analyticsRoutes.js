import express from 'express';
import { getScopedAnalyticsOverview, getScopedAnalyticsTrends } from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate, authorize('admin', 'recruiter'));

router.get('/overview', getScopedAnalyticsOverview);
router.get('/trends', getScopedAnalyticsTrends);

export default router;
