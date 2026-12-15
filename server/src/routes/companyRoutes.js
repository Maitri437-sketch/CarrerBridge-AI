import express from 'express';
import {
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
} from '../controllers/companyController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getCompanies);
router.get('/:id', getCompanyById);

router.post('/', authenticate, authorize('recruiter', 'admin'), createCompany);
router.put('/:id', authenticate, authorize('recruiter', 'admin'), updateCompany);

export default router;
