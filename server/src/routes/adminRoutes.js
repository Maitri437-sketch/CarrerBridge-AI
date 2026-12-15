import express from 'express';
import {
  getAdminDashboardAnalytics,
  getAdminChartsData,
  getAllStudents,
  toggleUserStatus,
  getAllRecruiters,
  getAllCompanies,
  verifyCompany,
  getAllJobs,
  approveJob,
  getAllApplications,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/analytics', getAdminDashboardAnalytics);
router.get('/charts', getAdminChartsData);
router.get('/students', getAllStudents);
router.patch('/users/:userId/toggle-status', toggleUserStatus);
router.get('/recruiters', getAllRecruiters);
router.get('/companies', getAllCompanies);
router.patch('/companies/:companyId/verify', verifyCompany);
router.get('/jobs', getAllJobs);
router.patch('/jobs/:jobId/approve', approveJob);
router.get('/applications', getAllApplications);

export default router;
