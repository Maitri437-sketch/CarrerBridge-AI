import { Company } from '../models/Company.js';
import { RecruiterProfile } from '../models/RecruiterProfile.js';
import { Job } from '../models/Job.js';
import { escapeRegex } from '../utils/regex.js';

// Create Company (by recruiter or admin)
export const createCompany = async (req, res, next) => {
  try {
    const { name, website, industry, description, location, size, logo } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Company name is required' });
    }

    const existing = await Company.findOne({ name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') });
    if (existing) {
      return res.status(409).json({ success: false, message: 'A company with this name already exists' });
    }

    const company = await Company.create({
      name: name.trim(),
      website,
      industry: industry || 'Technology',
      description,
      location,
      size,
      logo,
      createdBy: req.user._id,
      verificationStatus: req.user.role === 'admin' ? 'Verified' : 'Pending',
      verifiedAt: req.user.role === 'admin' ? new Date() : undefined,
      verifiedBy: req.user.role === 'admin' ? req.user._id : undefined,
    });

    // If recruiter created it, associate with their profile
    if (req.user.role === 'recruiter') {
      await RecruiterProfile.findOneAndUpdate(
        { user: req.user._id },
        { company: company._id, isCompanyAdmin: true }
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Company created successfully',
      company,
    });
  } catch (error) {
    next(error);
  }
};

// Get Companies with filters
export const getCompanies = async (req, res, next) => {
  try {
    const { search, status, industry } = req.query;
    const filter = {};

    if (status) {
      filter.verificationStatus = status;
    }
    if (industry) {
      filter.industry = new RegExp(escapeRegex(industry), 'i');
    }
    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { name: searchRegex },
        { industry: searchRegex },
        { location: searchRegex },
      ];
    }

    const companies = await Company.find(filter)
      .populate('createdBy', 'name email')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: companies.length,
      companies,
    });
  } catch (error) {
    next(error);
  }
};

// Get Company by ID
export const getCompanyById = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('verifiedBy', 'name email');

    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    const activeJobs = await Job.find({
      company: company._id,
      status: 'Active',
      approvalStatus: 'Approved',
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      company,
      activeJobs,
    });
  } catch (error) {
    next(error);
  }
};

// Update Company
export const updateCompany = async (req, res, next) => {
  try {
    const { id } = req.params;
    const company = await Company.findById(id);

    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    // Recruiter can only edit company if they are associated or admin
    if (req.user.role === 'recruiter') {
      const recProfile = await RecruiterProfile.findOne({ user: req.user._id });
      if (!recProfile || recProfile.company?.toString() !== id) {
        return res.status(403).json({ success: false, message: 'Not authorized to edit this company' });
      }
    }

    const { name, website, industry, description, location, size, logo } = req.body;
    if (name) company.name = name;
    if (website !== undefined) company.website = website;
    if (industry) company.industry = industry;
    if (description !== undefined) company.description = description;
    if (location !== undefined) company.location = location;
    if (size !== undefined) company.size = size;
    if (logo !== undefined) company.logo = logo;

    await company.save();

    return res.status(200).json({
      success: true,
      message: 'Company updated successfully',
      company,
    });
  } catch (error) {
    next(error);
  }
};
