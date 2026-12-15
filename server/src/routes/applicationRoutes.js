import express from 'express';
import {
  applyToJob,
  getStudentApplications,
  getApplicationById,
  getJobApplications,
  updateApplicationStatus,
} from '../controllers/applicationController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

// Student routes
router.post('/', authorize('student'), applyToJob);
router.get('/my-applications', authorize('student'), getStudentApplications);

// Shared / recruiter routes
router.get('/:id', getApplicationById);
router.get('/job/:jobId', authorize('recruiter', 'admin'), getJobApplications);
router.patch('/:id/status', authorize('recruiter', 'admin'), updateApplicationStatus);

export default router;
