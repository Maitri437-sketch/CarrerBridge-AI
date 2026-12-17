import { Application } from '../models/Application.js';
import { Job } from '../models/Job.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { Interview } from '../models/Interview.js';
import { calculateJobMatch } from '../services/aiService.js';
import { sendApplicationStatusEmail } from '../services/emailService.js';
import { sendNotificationToUser } from '../services/socketService.js';

// Apply to a Job (Student)
export const applyToJob = async (req, res, next) => {
  try {
    const { jobId, coverLetter, resumeUrl } = req.body;
    const studentId = req.user._id;

    const job = await Job.findById(jobId).populate('company');
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (job.status !== 'Active' || job.approvalStatus !== 'Approved') {
      return res.status(400).json({ success: false, message: 'This job is no longer accepting applications' });
    }

    if (job.deadline && new Date(job.deadline) < new Date()) {
      return res.status(400).json({ success: false, message: 'Application deadline for this position has passed' });
    }

    const existingApplication = await Application.findOne({ job: jobId, student: studentId });
    if (existingApplication) {
      return res.status(409).json({ success: false, message: 'You have already applied for this position' });
    }

    const profile = await StudentProfile.findOne({ user: studentId });
    const chosenResume = resumeUrl || profile?.resumeUrl || '';

    // Calculate AI match score
    const match = calculateJobMatch(job, profile);

    const application = await Application.create({
      job: jobId,
      student: studentId,
      studentProfile: profile ? profile._id : undefined,
      resumeUrl: chosenResume,
      coverLetter: coverLetter || '',
      matchScore: match.matchScore,
      matchDetails: {
        skillScore: Math.round(match.matchScore * 0.7),
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        reasons: match.reasons,
        improvementTips: match.improvementTips,
      },
      status: 'Applied',
      statusHistory: [
        {
          status: 'Applied',
          updatedBy: studentId,
          note: 'Application successfully submitted',
          date: new Date(),
        },
      ],
    });

    // Increment applicantsCount on Job
    await Job.findByIdAndUpdate(jobId, { $inc: { applicantsCount: 1 } });

    // Create Notification for the Recruiter
    const recruiterNotification = await Notification.create({
      recipient: job.postedBy,
      sender: studentId,
      type: 'application_update',
      title: 'New Applicant Received',
      message: `${req.user.name} applied for "${job.title}" with an AI match score of ${match.matchScore}%`,
      link: `/recruiter/jobs/${job._id}/applicants`,
    });
    sendNotificationToUser(job.postedBy, recruiterNotification);

    // Create Notification for the Student
    const studentNotification = await Notification.create({
      recipient: studentId,
      type: 'application_update',
      title: 'Application Submitted',
      message: `Your application for "${job.title}" at ${job.company?.name} was submitted. Match Score: ${match.matchScore}%`,
      link: `/student/applications`,
    });
    sendNotificationToUser(studentId, studentNotification);

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      application,
    });
  } catch (error) {
    next(error);
  }
};

// Get Current Student's Applications
export const getStudentApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ student: req.user._id })
      .populate({
        path: 'job',
        populate: { path: 'company', select: 'name logo location verificationStatus' },
      })
      .sort({ appliedAt: -1 });

    // Fetch related interviews if any
    const appIds = applications.map((a) => a._id);
    const interviews = await Interview.find({ application: { $in: appIds } });
    const interviewMap = new Map();
    interviews.forEach((i) => interviewMap.set(i.application.toString(), i));

    const enriched = applications.map((app) => {
      const obj = app.toObject();
      obj.interview = interviewMap.get(app._id.toString()) || null;
      return obj;
    });

    return res.status(200).json({
      success: true,
      count: enriched.length,
      applications: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// Get Single Application Details (Visual Timeline)
export const getApplicationById = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate({
        path: 'job',
        populate: { path: 'company' },
      })
      .populate('student', 'name email avatar')
      .populate('studentProfile')
      .populate('statusHistory.updatedBy', 'name role');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const isStudentOwner = application.student?._id?.toString() === req.user._id.toString();
    const isJobOwner = application.job?.postedBy?.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isStudentOwner && !isJobOwner) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this application' });
    }

    const interview = await Interview.findOne({ application: application._id }).populate('recruiter', 'name email');

    return res.status(200).json({
      success: true,
      application,
      interview,
    });
  } catch (error) {
    next(error);
  }
};

// Get Applications for a Job (Recruiter)
export const getJobApplications = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { status } = req.query;

    const job = await Job.findById(jobId).select('postedBy');
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    if (req.user.role !== 'admin' && job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to view applicants for this job' });
    }

    const filter = { job: jobId };
    if (status) {
      filter.status = status;
    }

    const applications = await Application.find(filter)
      .populate('student', 'name email avatar')
      .populate('studentProfile')
      .sort({ matchScore: -1, appliedAt: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

// Update Application Status (Recruiter / Admin)
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body;

    const validStatuses = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const application = await Application.findById(id).populate({
      path: 'job',
      populate: { path: 'company' },
    });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (req.user.role !== 'admin' && application.job?.postedBy?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this application' });
    }

    application.status = status;
    application.statusHistory.push({
      status,
      updatedBy: req.user._id,
      note: note || `Status updated to ${status}`,
      date: new Date(),
    });

    await application.save();

    // Fetch student info
    const student = await User.findById(application.student);

    // Notify Student
    const notif = await Notification.create({
      recipient: application.student,
      sender: req.user._id,
      type: 'application_update',
      title: `Application Status: ${status}`,
      message: `Your application for "${application.job.title}" is now ${status}. ${note ? `Note: ${note}` : ''}`,
      link: `/student/applications`,
    });
    sendNotificationToUser(application.student, notif);

    // Send Status Email
    if (student) {
      sendApplicationStatusEmail(application, student, application.job, note).catch((e) =>
        console.warn('[Email] Application status notification failed:', e.message)
      );
    }

    return res.status(200).json({
      success: true,
      message: `Application marked as ${status}`,
      application,
    });
  } catch (error) {
    next(error);
  }
};
