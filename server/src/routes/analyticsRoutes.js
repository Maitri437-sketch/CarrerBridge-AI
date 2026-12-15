import express from 'express';
import { getAdminDashboardAnalytics, getAdminChartsData } from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate, authorize('admin', 'recruiter'));

router.get('/overview', getAdminDashboardAnalytics);
router.get('/trends', getAdminChartsData);

export default router;
