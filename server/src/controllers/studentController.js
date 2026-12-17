import { StudentProfile } from '../models/StudentProfile.js';
import { User } from '../models/User.js';
import { Application } from '../models/Application.js';
import { Job } from '../models/Job.js';
import { Interview } from '../models/Interview.js';
import { Notification } from '../models/Notification.js';
import { calculateJobMatch, analyzeSkillGap, analyzeResume } from '../services/aiService.js';
import fs from 'fs';
import path from 'path';
import pdf from 'pdf-parse/lib/pdf-parse.js';

// Get Current Student Profile
export const getStudentProfile = async (req, res, next) => {
  try {
    let profile = await StudentProfile.findOne({ user: req.user._id }).populate('user', 'name email avatar');

    if (!profile) {
      profile = await StudentProfile.create({
        user: req.user._id,
        skills: [],
        projects: [],
      });
      profile = await profile.populate('user', 'name email avatar');
    }

    profile.calculateCompletion();
    await profile.save();

    return res.status(200).json({ success: true, profile });
  } catch (error) {
    next(error);
  }
};

// Update Student Profile
export const updateStudentProfile = async (req, res, next) => {
  try {
    let profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new StudentProfile({ user: req.user._id });
    }

    const {
      phone,
      college,
      degree,
      branch,
      graduationYear,
      cgpa,
      skills,
      programmingLanguages,
      tools,
      certifications,
      projects,
      experience,
      github,
      linkedin,
      portfolio,
      targetRole,
    } = req.body;

    if (phone !== undefined) profile.phone = phone;
    if (college !== undefined) profile.college = college;
    if (degree !== undefined) profile.degree = degree;
    if (branch !== undefined) profile.branch = branch;
    if (graduationYear !== undefined) {
      profile.graduationYear = graduationYear === '' || graduationYear === null ? undefined : Number(graduationYear);
    }
    if (cgpa !== undefined) {
      profile.cgpa = cgpa === '' || cgpa === null ? undefined : Number(cgpa);
    }
    if (skills !== undefined) {
      profile.skills = (Array.isArray(skills) ? skills : skills.split(','))
        .map((s) => String(s).trim())
        .filter(Boolean);
    }
    if (programmingLanguages !== undefined) {
      profile.programmingLanguages = (Array.isArray(programmingLanguages) ? programmingLanguages : programmingLanguages.split(','))
        .map((s) => String(s).trim())
        .filter(Boolean);
    }
    if (tools !== undefined) {
      profile.tools = (Array.isArray(tools) ? tools : tools.split(','))
        .map((s) => String(s).trim())
        .filter(Boolean);
    }
    if (certifications !== undefined) profile.certifications = certifications;
    if (projects !== undefined) profile.projects = projects;
    if (experience !== undefined) profile.experience = experience;
    if (github !== undefined) profile.github = github;
    if (linkedin !== undefined) profile.linkedin = linkedin;
    if (portfolio !== undefined) profile.portfolio = portfolio;
    if (targetRole !== undefined) profile.targetRole = targetRole;

    profile.calculateCompletion();
    await profile.save();

    const populated = await profile.populate('user', 'name email avatar');
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      profile: populated,
    });
  } catch (error) {
    next(error);
  }
};

// Upload Resume File
export const uploadResumeFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select a file to upload' });
    }

    let profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new StudentProfile({ user: req.user._id });
    }

    const relativePath = `/uploads/${req.file.filename}`;
    profile.resumeUrl = relativePath;
    profile.resumeOriginalName = req.file.originalname;
    profile.resumeUploadedAt = new Date();

    let extractedText = '';
    const filePath = req.file.path;

    if (req.file.mimetype === 'application/pdf' || req.file.originalname.endsWith('.pdf')) {
      try {
        const dataBuffer = fs.readFileSync(filePath);
        const pdfData = await pdf(dataBuffer);
        extractedText = pdfData.text || '';
      } catch (err) {
        console.warn('[PDF Parse] Error extracting text:', err.message);
      }
    }

    profile.calculateCompletion();
    await profile.save();

    // Run AI analysis
    const analysis = await analyzeResume(extractedText, profile);

    return res.status(200).json({
      success: true,
      message: 'Resume uploaded and analyzed successfully',
      resumeUrl: relativePath,
      fileName: req.file.originalname,
      analysis,
    });
  } catch (error) {
    next(error);
  }
};

// Student Dashboard Stats
export const getStudentDashboardStats = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    let profile = await StudentProfile.findOne({ user: studentId });

    if (!profile) {
      profile = await StudentProfile.create({ user: studentId });
    }

    profile.calculateCompletion();
    await profile.save();

    // Query application metrics
    const applications = await Application.find({ student: studentId });
    const totalApplications = applications.length;
    const underReview = applications.filter((a) => a.status === 'Under Review').length;
    const shortlisted = applications.filter((a) => a.status === 'Shortlisted').length;
    const interviewCount = applications.filter((a) => a.status === 'Interview').length;
    const selected = applications.filter((a) => a.status === 'Selected').length;
    const rejected = applications.filter((a) => a.status === 'Rejected').length;

    // Upcoming interviews
    const upcomingInterviews = await Interview.find({
      candidate: studentId,
      scheduledDate: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      status: 'Scheduled',
    })
      .populate('job', 'title location workMode jobType')
      .populate('recruiter', 'name email')
      .sort({ scheduledDate: 1, scheduledTime: 1 })
      .limit(5);

    // Active Jobs & AI Matching for recommendations
    const activeJobs = await Job.find({ status: 'Active', approvalStatus: 'Approved' })
      .populate('company', 'name logo location verificationStatus')
      .sort({ createdAt: -1 })
      .limit(10);

    const recommendedJobs = activeJobs.map((job) => {
      const match = calculateJobMatch(job, profile);
      return {
        ...job.toObject(),
        matchScore: match.matchScore,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
      };
    }).sort((a, b) => b.matchScore - a.matchScore).slice(0, 5);

    // Skill Gap Analysis for Target Role
    const skillGap = analyzeSkillGap(profile.targetRole || 'Full Stack Developer', profile.skills || []);

    // Unread notifications
    const unreadNotifications = await Notification.countDocuments({
      recipient: studentId,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      stats: {
        profileCompletion: profile.profileCompletion,
        totalApplications,
        underReview,
        shortlisted,
        interviews: interviewCount,
        selected,
        rejected,
        unreadNotifications,
      },
      recommendedJobs,
      skillGap,
      upcomingInterviews,
    });
  } catch (error) {
    next(error);
  }
};
