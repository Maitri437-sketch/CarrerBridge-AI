import express from 'express';
import {
  scheduleInterview,
  getStudentInterviews,
  getRecruiterInterviews,
  updateInterview,
} from '../controllers/interviewController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.post('/schedule', authorize('recruiter', 'admin'), scheduleInterview);
router.get('/student', authorize('student'), getStudentInterviews);
router.get('/recruiter', authorize('recruiter', 'admin'), getRecruiterInterviews);
router.put('/:id', authorize('recruiter', 'admin'), updateInterview);

export default router;
