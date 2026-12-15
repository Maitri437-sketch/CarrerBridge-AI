import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { RecruiterProfile } from '../models/RecruiterProfile.js';
import { Company } from '../models/Company.js';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { Notification } from '../models/Notification.js';
import { sendNotificationToUser } from '../services/socketService.js';

// Admin Dashboard Analytics
export const getAdminDashboardAnalytics = async (req, res, next) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalRecruiters = await User.countDocuments({ role: 'recruiter' });
    const totalCompanies = await Company.countDocuments();
    const verifiedCompanies = await Company.countDocuments({ verificationStatus: 'Verified' });
    const pendingCompanies = await Company.countDocuments({ verificationStatus: 'Pending' });

    const totalJobs = await Job.countDocuments({ jobType: 'Full-time' });
    const totalInternships = await Job.countDocuments({ jobType: 'Internship' });
    const activeJobs = await Job.countDocuments({ status: 'Active' });

    const totalApplications = await Application.countDocuments();
    const selectedStudents = await Application.countDocuments({ status: 'Selected' });
    const activeApplications = await Application.countDocuments({
      status: { $in: ['Applied', 'Under Review', 'Shortlisted', 'Interview'] },
    });

    // Calculate placement percentage
    const placementPercentage =
      totalStudents > 0 ? Math.min(100, Math.round((selectedStudents / totalStudents) * 100)) : 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalRecruiters,
        totalCompanies,
        verifiedCompanies,
        pendingCompanies,
        totalJobs,
        totalInternships,
        activeJobs,
        totalApplications,
        selectedStudents,
        placementPercentage,
        activeApplications,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Admin Charts & Visual Insights
export const getAdminChartsData = async (req, res, next) => {
  try {
    // 1. Applications by Status
    const statusCounts = await Application.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const statusData = statusCounts.map((s) => ({ name: s._id, value: s.count }));

    // 2. Internship vs Full-Time
    const jobTypeCounts = await Job.aggregate([
      { $group: { _id: '$jobType', count: { $sum: 1 } } },
    ]);
    const jobTypeData = jobTypeCounts.map((j) => ({ name: j._id, value: j.count }));

    // 3. Placements / Applications by Branch
    const branchCounts = await StudentProfile.aggregate([
      { $match: { branch: { $exists: true, $ne: '' } } },
      { $group: { _id: '$branch', students: { $sum: 1 } } },
      { $sort: { students: -1 } },
      { $limit: 6 },
    ]);
    const branchData = branchCounts.map((b) => ({ branch: b._id, count: b.students }));

    // 4. Jobs by Industry
    const industryCounts = await Company.aggregate([
      { $group: { _id: '$industry', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]);
    const industryData = industryCounts.map((i) => ({ industry: i._id || 'Technology', count: i.count }));

    // 5. Top Skills in Demand
    const skillsInDemand = await Job.aggregate([
      { $unwind: '$requiredSkills' },
      { $group: { _id: '$requiredSkills', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]);
    const skillsData = skillsInDemand.map((s) => ({ skill: s._id, demand: s.count }));

    // 6. Application Trends (Monthly simulation/data)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const monthlyData = [];

    for (let i = 5; i >= 0; i--) {
      const mIdx = (currentMonth - i + 12) % 12;
      monthlyData.push({
        month: monthNames[mIdx],
        applications: Math.max(12, Math.floor(Math.random() * 45) + (5 - i) * 15),
        shortlisted: Math.max(4, Math.floor(Math.random() * 20) + (5 - i) * 8),
        placed: Math.max(2, Math.floor(Math.random() * 10) + (5 - i) * 4),
      });
    }

    return res.status(200).json({
      success: true,
      charts: {
        statusData,
        jobTypeData,
        branchData,
        industryData,
        skillsData,
        monthlyData,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Manage Students
export const getAllStudents = async (req, res, next) => {
  try {
    const { search, branch, graduationYear } = req.query;

    const studentUsers = await User.find({ role: 'student' }).select('name email avatar isActive createdAt');
    const studentUserIds = studentUsers.map((u) => u._id);

    const filter = { user: { $in: studentUserIds } };
    if (branch) filter.branch = new RegExp(branch, 'i');
    if (graduationYear) filter.graduationYear = Number(graduationYear);

    const profiles = await StudentProfile.find(filter).populate('user', 'name email avatar isActive createdAt');

    // Combine user details
    let list = profiles.map((p) => ({
      _id: p.user?._id,
      profileId: p._id,
      name: p.user?.name,
      email: p.user?.email,
      avatar: p.user?.avatar,
      isActive: p.user?.isActive,
      college: p.college,
      degree: p.degree,
      branch: p.branch,
      graduationYear: p.graduationYear,
      cgpa: p.cgpa,
      skills: p.skills,
      targetRole: p.targetRole,
      profileCompletion: p.profileCompletion,
      createdAt: p.user?.createdAt,
    }));

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q) ||
          s.branch?.toLowerCase().includes(q) ||
          s.college?.toLowerCase().includes(q)
      );
    }

    return res.status(200).json({ success: true, count: list.length, students: list });
  } catch (error) {
    next(error);
  }
};

// Toggle User Status (Activate / Deactivate)
export const toggleUserStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Cannot deactivate an admin account' });
    }

    user.isActive = !user.isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `User account has been ${user.isActive ? 'activated' : 'deactivated'}`,
      user: { id: user._id, isActive: user.isActive },
    });
  } catch (error) {
    next(error);
  }
};

// Manage Recruiters
export const getAllRecruiters = async (req, res, next) => {
  try {
    const recruiters = await RecruiterProfile.find()
      .populate('user', 'name email avatar isActive createdAt')
      .populate('company');

    return res.status(200).json({ success: true, count: recruiters.length, recruiters });
  } catch (error) {
    next(error);
  }
};

// Manage Companies
export const getAllCompanies = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.verificationStatus = status;

    const companies = await Company.find(filter)
      .populate('createdBy', 'name email')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: companies.length, companies });
  } catch (error) {
    next(error);
  }
};

// Verify Company (Verify / Reject)
export const verifyCompany = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { status, rejectionReason } = req.body;

    if (!['Verified', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be Verified or Rejected' });
    }

    const company = await Company.findById(companyId);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    company.verificationStatus = status;
    company.verifiedBy = req.user._id;
    company.verifiedAt = new Date();
    if (rejectionReason) company.rejectionReason = rejectionReason;

    await company.save();

    // Notify recruiter who created the company
    if (company.createdBy) {
      const notif = await Notification.create({
        recipient: company.createdBy,
        sender: req.user._id,
        type: 'company_verified',
        title: `Company Verification: ${status}`,
        message:
          status === 'Verified'
            ? `Congratulations! ${company.name} has been verified by the placement administration. You can now post jobs.`
            : `${company.name} verification was rejected. Reason: ${rejectionReason || 'Documentation insufficient.'}`,
        link: '/recruiter/dashboard',
      });
      sendNotificationToUser(company.createdBy, notif);
    }

    return res.status(200).json({
      success: true,
      message: `Company marked as ${status}`,
      company,
    });
  } catch (error) {
    next(error);
  }
};

// Manage All Jobs
export const getAllJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find()
      .populate('company', 'name logo verificationStatus')
      .populate('postedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: jobs.length, jobs });
  } catch (error) {
    next(error);
  }
};

// Approve / Reject Job
export const approveJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { approvalStatus } = req.body;

    if (!['Approved', 'Rejected'].includes(approvalStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid approval status' });
    }

    const job = await Job.findByIdAndUpdate(jobId, { approvalStatus }, { new: true });
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    return res.status(200).json({
      success: true,
      message: `Job ${approvalStatus.toLowerCase()} successfully`,
      job,
    });
  } catch (error) {
    next(error);
  }
};

// View All Placement Applications
export const getAllApplications = async (req, res, next) => {
  try {
    const applications = await Application.find()
      .populate({
        path: 'job',
        populate: { path: 'company', select: 'name logo' },
      })
      .populate('student', 'name email avatar')
      .populate('studentProfile')
      .sort({ appliedAt: -1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};
