import express from 'express';
import {
  getStudentProfile,
  updateStudentProfile,
  uploadResumeFile,
  getStudentDashboardStats,
} from '../controllers/studentController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.use(authenticate);

router.get('/profile', authorize('student', 'admin'), getStudentProfile);
router.put('/profile', authorize('student'), updateStudentProfile);
router.post('/upload-resume', authorize('student'), upload.single('resume'), uploadResumeFile);
router.get('/dashboard', authorize('student'), getStudentDashboardStats);

export default router;
