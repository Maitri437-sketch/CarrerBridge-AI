import { RecruiterProfile } from '../models/RecruiterProfile.js';
import { Company } from '../models/Company.js';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Interview } from '../models/Interview.js';
import { User } from '../models/User.js';
import { calculateJobMatch } from '../services/aiService.js';
import { escapeRegex } from '../utils/regex.js';

// Get Recruiter Profile
export const getRecruiterProfile = async (req, res, next) => {
  try {
    let profile = await RecruiterProfile.findOne({ user: req.user._id })
      .populate('user', 'name email avatar')
      .populate('company');

    if (!profile) {
      profile = await RecruiterProfile.create({ user: req.user._id });
      profile = await profile.populate(['user', 'company']);
    }

    return res.status(200).json({ success: true, profile });
  } catch (error) {
    next(error);
  }
};

// Update Recruiter Profile
export const updateRecruiterProfile = async (req, res, next) => {
  try {
    const { designation, phone, linkedin } = req.body;
    let profile = await RecruiterProfile.findOne({ user: req.user._id });

    if (!profile) {
      profile = new RecruiterProfile({ user: req.user._id });
    }

    if (designation !== undefined) profile.designation = designation;
    if (phone !== undefined) profile.phone = phone;
    if (linkedin !== undefined) profile.linkedin = linkedin;

    await profile.save();
    const updated = await profile.populate(['user', 'company']);

    return res.status(200).json({
      success: true,
      message: 'Recruiter profile updated successfully',
      profile: updated,
    });
  } catch (error) {
    next(error);
  }
};

// Recruiter Dashboard Stats
export const getRecruiterDashboardStats = async (req, res, next) => {
  try {
    const recruiterId = req.user._id;

    // Get jobs posted by recruiter
    const recruiterJobs = await Job.find({ postedBy: recruiterId });
    const jobIds = recruiterJobs.map((j) => j._id);

    const activeJobs = recruiterJobs.filter((j) => j.status === 'Active').length;

    // Get applications for these jobs
    const applications = await Application.find({ job: { $in: jobIds } })
      .populate('student', 'name email avatar')
      .populate('job', 'title jobType location');

    const totalApplicants = applications.length;
    const shortlistedCount = applications.filter((a) => a.status === 'Shortlisted').length;
    const hiredCount = applications.filter((a) => a.status === 'Selected').length;

    // Get interviews scheduled by this recruiter
    const interviewCount = await Interview.countDocuments({
      recruiter: recruiterId,
      status: { $in: ['Scheduled', 'Completed'] },
    });

    // Recent 5 applicants
    const recentApplicants = applications
      .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      stats: {
        activeJobs,
        totalApplicants,
        shortlistedCandidates: shortlistedCount,
        interviews: interviewCount,
        hiredCandidates: hiredCount,
      },
      recentApplicants,
      activeJobsList: recruiterJobs.slice(0, 5),
    });
  } catch (error) {
    next(error);
  }
};

// Search Candidates
export const searchCandidates = async (req, res, next) => {
  try {
    const { skills, minCgpa, degree, branch, graduationYear, location, q } = req.query;

    const filter = {};

    if (minCgpa) {
      filter.cgpa = { $gte: Number(minCgpa) };
    }
    if (degree) {
      filter.degree = new RegExp(escapeRegex(degree), 'i');
    }
    if (branch) {
      filter.branch = new RegExp(escapeRegex(branch), 'i');
    }
    if (graduationYear) {
      filter.graduationYear = Number(graduationYear);
    }
    if (location) {
      filter.college = new RegExp(escapeRegex(location), 'i');
    }

    if (skills) {
      const skillsArray = skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => new RegExp(escapeRegex(s), 'i'));
      if (skillsArray.length > 0) {
        filter.$or = [
          { skills: { $in: skillsArray } },
          { programmingLanguages: { $in: skillsArray } },
          { tools: { $in: skillsArray } },
        ];
      }
    }

    let candidates = await StudentProfile.find(filter)
      .populate('user', 'name email avatar isActive')
      .limit(50);

    // Filter out inactive users
    candidates = candidates.filter((c) => c.user && c.user.isActive);

    if (q) {
      const query = q.toLowerCase();
      candidates = candidates.filter(
        (c) =>
          c.user?.name?.toLowerCase().includes(query) ||
          c.college?.toLowerCase().includes(query) ||
          c.skills?.some((s) => s.toLowerCase().includes(query)) ||
          c.targetRole?.toLowerCase().includes(query)
      );
    }

    return res.status(200).json({
      success: true,
      count: candidates.length,
      candidates,
    });
  } catch (error) {
    next(error);
  }
};

// AI Candidate Matching for a Specific Job
export const aiAnalyzeCandidates = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const job = await Job.findById(jobId).populate('company');

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (req.user.role !== 'admin' && job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to analyze candidates for this job' });
    }

    // Get all applicants for this job
    const applications = await Application.find({ job: jobId })
      .populate('student', 'name email avatar')
      .populate('studentProfile');

    const analyzedCandidates = [];

    for (const app of applications) {
      let profile = app.studentProfile;
      if (!profile && app.student) {
        profile = await StudentProfile.findOne({ user: app.student._id });
      }

      if (!profile) continue;

      const match = calculateJobMatch(job, profile);

      // Save match score to application for persistence
      app.matchScore = match.matchScore;
      app.matchDetails = {
        skillScore: Math.round(match.matchScore * 0.7),
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        reasons: match.reasons,
        improvementTips: match.improvementTips,
      };
      await app.save();

      analyzedCandidates.push({
        applicationId: app._id,
        student: app.student,
        profile,
        status: app.status,
        appliedAt: app.appliedAt,
        resumeUrl: app.resumeUrl || profile.resumeUrl,
        matchScore: match.matchScore,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        reasons: match.reasons,
        improvementTips: match.improvementTips,
      });
    }

    // Rank descending by match score
    analyzedCandidates.sort((a, b) => b.matchScore - a.matchScore);

    return res.status(200).json({
      success: true,
      message: 'AI Candidate Analysis complete. Recruiter decision required.',
      job: {
        id: job._id,
        title: job.title,
        requiredSkills: job.requiredSkills,
      },
      count: analyzedCandidates.length,
      candidates: analyzedCandidates,
    });
  } catch (error) {
    next(error);
  }
};
