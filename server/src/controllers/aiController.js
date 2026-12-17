import { StudentProfile } from '../models/StudentProfile.js';
import { Job } from '../models/Job.js';
import { Resume } from '../models/Resume.js';
import {
  analyzeResume as runAiResumeAnalysis,
  analyzeSkillGap,
  calculateJobMatch,
  chatWithCareerAssistant,
} from '../services/aiService.js';
import fs from 'fs';
import pdf from 'pdf-parse/lib/pdf-parse.js';

// Analyze Resume
export const analyzeResume = async (req, res, next) => {
  try {
    let resumeText = req.body.resumeText || '';
    let structuredData = null;

    if (req.file) {
      if (req.file.mimetype === 'application/pdf' || req.file.originalname.endsWith('.pdf')) {
        const dataBuffer = fs.readFileSync(req.file.path);
        const pdfData = await pdf(dataBuffer);
        resumeText = pdfData.text || '';
      }
    } else if (!resumeText) {
      // Look up student's saved resume
      const resume = await Resume.findOne({ user: req.user._id, isPrimary: true });
      if (resume) {
        structuredData = resume;
        resumeText = JSON.stringify(resume);
      } else {
        const profile = await StudentProfile.findOne({ user: req.user._id });
        if (profile) {
          structuredData = profile;
          resumeText = JSON.stringify(profile);
        }
      }
    }

    if (!resumeText && !structuredData) {
      return res.status(400).json({
        success: false,
        message: 'No resume content provided. Upload a PDF or build your resume first.',
      });
    }

    const analysis = await runAiResumeAnalysis(resumeText, structuredData);

    return res.status(200).json({
      success: true,
      analysis,
    });
  } catch (error) {
    next(error);
  }
};

// Skill Gap Analysis
export const getSkillGapAnalysis = async (req, res, next) => {
  try {
    const { targetRole } = req.query;
    let currentSkills = [];
    let profileTargetRole = '';

    if (req.user) {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      if (profile) {
        profileTargetRole = profile.targetRole || '';
        currentSkills = [
          ...(profile.skills || []),
          ...(profile.programmingLanguages || []),
          ...(profile.tools || []),
        ];
      }
    }

    const roleToAnalyze = targetRole || profileTargetRole || 'Full Stack Developer';
    const gapAnalysis = analyzeSkillGap(roleToAnalyze, currentSkills);

    return res.status(200).json({
      success: true,
      gapAnalysis,
    });
  } catch (error) {
    next(error);
  }
};

// Job Match Analysis
export const getJobMatchAnalysis = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const job = await Job.findById(jobId).populate('company');

    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const profile = await StudentProfile.findOne({ user: req.user._id });
    const match = calculateJobMatch(job, profile);

    return res.status(200).json({
      success: true,
      job: {
        id: job._id,
        title: job.title,
        company: job.company?.name,
      },
      match,
    });
  } catch (error) {
    next(error);
  }
};

// Career Assistant Interactive Chat
export const careerAssistantChat = async (req, res, next) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, message: 'Messages array is required' });
    }

    let studentProfile = null;
    if (req.user && req.user.role === 'student') {
      studentProfile = await StudentProfile.findOne({ user: req.user._id });
    }

    const reply = await chatWithCareerAssistant(messages, studentProfile);

    return res.status(200).json({
      success: true,
      reply,
    });
  } catch (error) {
    next(error);
  }
};
