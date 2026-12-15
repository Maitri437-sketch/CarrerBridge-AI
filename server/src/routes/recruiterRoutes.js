import express from 'express';
import {
  getRecruiterProfile,
  updateRecruiterProfile,
  getRecruiterDashboardStats,
  searchCandidates,
  aiAnalyzeCandidates,
} from '../controllers/recruiterController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/profile', authorize('recruiter', 'admin'), getRecruiterProfile);
router.put('/profile', authorize('recruiter'), updateRecruiterProfile);
router.get('/dashboard', authorize('recruiter'), getRecruiterDashboardStats);
router.get('/candidates/search', authorize('recruiter', 'admin'), searchCandidates);
router.get('/jobs/:jobId/ai-analyze', authorize('recruiter', 'admin'), aiAnalyzeCandidates);

export default router;
