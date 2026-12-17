import { Job } from '../models/Job.js';
import { Company } from '../models/Company.js';
import { RecruiterProfile } from '../models/RecruiterProfile.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { SavedJob } from '../models/SavedJob.js';
import { Application } from '../models/Application.js';
import { calculateJobMatch } from '../services/aiService.js';
import { escapeRegex } from '../utils/regex.js';

// Create a Job (Recruiter only, requires verified company)
export const createJob = async (req, res, next) => {
  try {
    const recruiterProfile = await RecruiterProfile.findOne({ user: req.user._id }).populate('company');

    if (!recruiterProfile || !recruiterProfile.company) {
      return res.status(400).json({
        success: false,
        message: 'You must link or register your company before posting jobs',
      });
    }

    if (recruiterProfile.company.verificationStatus !== 'Verified' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Your company is currently pending verification. Only verified recruiters can publish jobs.',
      });
    }

    const {
      title,
      description,
      requirements,
      responsibilities,
      location,
      workMode,
      jobType,
      salary,
      stipend,
      experience,
      requiredSkills,
      preferredSkills,
      deadline,
      openings,
    } = req.body;

    if (!title || !description || !location || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required job fields (title, description, location, deadline)',
      });
    }

    const job = await Job.create({
      title,
      company: recruiterProfile.company._id,
      postedBy: req.user._id,
      description,
      requirements: Array.isArray(requirements) ? requirements : (requirements ? requirements.split('\n').filter(Boolean) : []),
      responsibilities: Array.isArray(responsibilities) ? responsibilities : (responsibilities ? responsibilities.split('\n').filter(Boolean) : []),
      location,
      workMode: workMode || 'On-site',
      jobType: jobType || 'Full-time',
      salary: salary || { min: 0, max: 0, currency: 'INR', period: 'LPA' },
      stipend: stipend || { amount: 0, period: 'per month' },
      experience: experience || '0-1 years',
      requiredSkills: Array.isArray(requiredSkills)
        ? requiredSkills.map((s) => String(s).trim()).filter(Boolean)
        : (requiredSkills ? requiredSkills.split(',').map((s) => s.trim()).filter(Boolean) : []),
      preferredSkills: Array.isArray(preferredSkills)
        ? preferredSkills.map((s) => String(s).trim()).filter(Boolean)
        : (preferredSkills ? preferredSkills.split(',').map((s) => s.trim()).filter(Boolean) : []),
      deadline: new Date(deadline),
      openings: Number(openings) || 1,
      status: 'Active',
      approvalStatus: 'Approved',
    });

    return res.status(201).json({
      success: true,
      message: 'Job posted successfully',
      job,
    });
  } catch (error) {
    next(error);
  }
};

// Get All Jobs with Search, Filters, Pagination
export const getJobs = async (req, res, next) => {
  try {
    const {
      search,
      jobType,
      workMode,
      location,
      minSalary,
      skill,
      experience,
      sort = 'latest',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {
      status: 'Active',
      approvalStatus: 'Approved',
    };

    if (jobType) {
      filter.jobType = jobType;
    }
    if (workMode) {
      filter.workMode = workMode;
    }
    if (location) {
      filter.location = new RegExp(escapeRegex(location), 'i');
    }
    if (experience) {
      filter.experience = new RegExp(escapeRegex(experience), 'i');
    }
    if (minSalary) {
      filter['salary.min'] = { $gte: Number(minSalary) };
    }
    if (skill) {
      filter.requiredSkills = { $in: [new RegExp(escapeRegex(skill), 'i')] };
    }

    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), 'i');
      const matchedCompanies = await Company.find({ name: searchRegex }).select('_id');
      const companyIds = matchedCompanies.map((c) => c._id);

      filter.$or = [
        { title: searchRegex },
        { location: searchRegex },
        { requiredSkills: { $in: [searchRegex] } },
        { company: { $in: companyIds } },
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'deadline') sortOption = { deadline: 1 };
    if (sort === 'salary') sortOption = { 'salary.max': -1 };
    if (sort === 'oldest') sortOption = { createdAt: 1 };

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (safePage - 1) * safeLimit;
    const totalJobs = await Job.countDocuments(filter);

    const jobs = await Job.find(filter)
      .populate('company', 'name logo location verificationStatus industry')
      .populate('postedBy', 'name')
      .sort(sortOption)
      .skip(skip)
      .limit(safeLimit);

    // If user is a student, compute match score for each job
    let studentProfile = null;
    let savedJobIds = new Set();
    let appliedJobIds = new Set();

    if (req.user && req.user.role === 'student') {
      studentProfile = await StudentProfile.findOne({ user: req.user._id });
      const saved = await SavedJob.find({ student: req.user._id });
      savedJobIds = new Set(saved.map((s) => s.job.toString()));

      const applications = await Application.find({ student: req.user._id });
      appliedJobIds = new Set(applications.map((a) => a.job.toString()));
    }

    const transformedJobs = jobs.map((j) => {
      const jobObj = j.toObject();
      if (studentProfile) {
        const match = calculateJobMatch(jobObj, studentProfile);
        jobObj.matchScore = match.matchScore;
        jobObj.matchedSkills = match.matchedSkills;
        jobObj.missingSkills = match.missingSkills;
      }
      jobObj.isSaved = savedJobIds.has(j._id.toString());
      jobObj.hasApplied = appliedJobIds.has(j._id.toString());
      return jobObj;
    });

    return res.status(200).json({
      success: true,
      totalJobs,
      totalPages: Math.ceil(totalJobs / safeLimit),
      currentPage: safePage,
      jobs: transformedJobs,
    });
  } catch (error) {
    next(error);
  }
};

// Get Single Job By ID
export const getJobById = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('company')
      .populate('postedBy', 'name email avatar');

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job posting not found' });
    }

    const jobObj = job.toObject();

    if (req.user && req.user.role === 'student') {
      const studentProfile = await StudentProfile.findOne({ user: req.user._id });
      if (studentProfile) {
        const match = calculateJobMatch(jobObj, studentProfile);
        jobObj.match = match;
      }

      const saved = await SavedJob.findOne({ student: req.user._id, job: job._id });
      jobObj.isSaved = !!saved;

      const application = await Application.findOne({ student: req.user._id, job: job._id });
      jobObj.application = application;
    }

    return res.status(200).json({ success: true, job: jobObj });
  } catch (error) {
    next(error);
  }
};

// Update Job (Recruiter / Admin)
export const updateJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (req.user.role !== 'admin' && job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this job' });
    }

    const allowedFields = [
      'title',
      'description',
      'requirements',
      'responsibilities',
      'location',
      'workMode',
      'jobType',
      'salary',
      'stipend',
      'experience',
      'requiredSkills',
      'preferredSkills',
      'deadline',
      'openings',
      'status',
    ];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        job[field] = req.body[field];
      }
    });
    await job.save();

    return res.status(200).json({
      success: true,
      message: 'Job updated successfully',
      job,
    });
  } catch (error) {
    next(error);
  }
};

// Delete / Close Job
export const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (req.user.role !== 'admin' && job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to remove this job' });
    }

    job.status = 'Closed';
    await job.save();

    return res.status(200).json({ success: true, message: 'Job has been closed successfully' });
  } catch (error) {
    next(error);
  }
};

// Get Recruiter's Posted Jobs
export const getRecruiterJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id })
      .populate('company', 'name logo verificationStatus')
      .sort({ createdAt: -1 });

    const jobIds = jobs.map((j) => j._id);
    const applications = await Application.find({ job: { $in: jobIds } });

    const jobsWithCounts = jobs.map((j) => {
      const appCount = applications.filter((a) => a.job.toString() === j._id.toString()).length;
      return {
        ...j.toObject(),
        applicantsCount: appCount,
      };
    });

    return res.status(200).json({
      success: true,
      count: jobsWithCounts.length,
      jobs: jobsWithCounts,
    });
  } catch (error) {
    next(error);
  }
};

// Bookmark / Save Job
export const saveJob = async (req, res, next) => {
  try {
    const { jobId } = req.body;
    const jobExists = await Job.exists({ _id: jobId });
    if (!jobExists) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    const existing = await SavedJob.findOne({ student: req.user._id, job: jobId });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Job already saved' });
    }

    await SavedJob.create({ student: req.user._id, job: jobId });
    return res.status(200).json({ success: true, message: 'Job bookmarked successfully' });
  } catch (error) {
    next(error);
  }
};

// Remove Bookmark
export const unsaveJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    await SavedJob.findOneAndDelete({ student: req.user._id, job: jobId });
    return res.status(200).json({ success: true, message: 'Job removed from bookmarks' });
  } catch (error) {
    next(error);
  }
};

// Get Saved Jobs
export const getSavedJobs = async (req, res, next) => {
  try {
    const saved = await SavedJob.find({ student: req.user._id })
      .populate({
        path: 'job',
        populate: { path: 'company', select: 'name logo location verificationStatus' },
      })
      .sort({ createdAt: -1 });

    const jobs = saved.filter((s) => s.job != null).map((s) => s.job);
    return res.status(200).json({ success: true, count: jobs.length, jobs });
  } catch (error) {
    next(error);
  }
};
