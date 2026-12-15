import express from 'express';
import {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
  getRecruiterJobs,
  saveJob,
  unsaveJob,
  getSavedJobs,
} from '../controllers/jobController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { verifyToken } from '../config/jwt.js';
import { User } from '../models/User.js';

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      req.user = await User.findById(decoded.id).select('-password');
    }
  } catch (err) {
    // Ignore invalid token for optional auth
  }
  next();
};

const router = express.Router();

// Public / optionally authenticated browsing
router.get('/', optionalAuth, getJobs);
router.get('/recruiter/my-jobs', authenticate, authorize('recruiter', 'admin'), getRecruiterJobs);
router.get('/saved', authenticate, authorize('student'), getSavedJobs);
router.post('/saved', authenticate, authorize('student'), saveJob);
router.delete('/saved/:jobId', authenticate, authorize('student'), unsaveJob);
router.get('/:id', optionalAuth, getJobById);

// Recruiter / Admin job management
router.post('/', authenticate, authorize('recruiter', 'admin'), createJob);
router.put('/:id', authenticate, authorize('recruiter', 'admin'), updateJob);
router.delete('/:id', authenticate, authorize('recruiter', 'admin'), deleteJob);

export default router;
