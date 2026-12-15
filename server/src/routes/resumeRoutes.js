import express from 'express';
import {
  getMyResume,
  saveResume,
  uploadExistingPdf,
} from '../controllers/resumeController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.use(authenticate);

router.get('/my-resume', authorize('student'), getMyResume);
router.post('/save', authorize('student'), saveResume);
router.post('/upload-pdf', authorize('student'), upload.single('resume'), uploadExistingPdf);

export default router;
