import express from 'express';
import {
  analyzeResume,
  getSkillGapAnalysis,
  getJobMatchAnalysis,
  careerAssistantChat,
} from '../controllers/aiController.js';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.use(authenticate);

router.post('/analyze-resume', upload.single('resume'), analyzeResume);
router.get('/skill-gap', getSkillGapAnalysis);
router.get('/job-match/:jobId', getJobMatchAnalysis);
router.post('/chat', careerAssistantChat);

export default router;
