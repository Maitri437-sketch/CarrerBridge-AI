import { Interview } from '../models/Interview.js';
import { Application } from '../models/Application.js';
import { Job } from '../models/Job.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { sendInterviewScheduledEmail } from '../services/emailService.js';
import { sendNotificationToUser } from '../services/socketService.js';

// Schedule Interview (Recruiter)
export const scheduleInterview = async (req, res, next) => {
  try {
    const {
      applicationId,
      interviewType,
      scheduledDate,
      scheduledTime,
      meetingLink,
      locationDetails,
      interviewer,
      notes,
    } = req.body;

    if (!applicationId || !scheduledDate || !scheduledTime) {
      return res.status(400).json({
        success: false,
        message: 'Application ID, scheduled date, and scheduled time are required',
      });
    }

    const application = await Application.findById(applicationId).populate({
      path: 'job',
      populate: { path: 'company' },
    });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (req.user.role !== 'admin' && application.job?.postedBy?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to schedule interviews for this job' });
    }

    const interview = await Interview.create({
      application: applicationId,
      job: application.job._id,
      candidate: application.student,
      recruiter: req.user._id,
      interviewType: interviewType || 'Online',
      scheduledDate: new Date(scheduledDate),
      scheduledTime,
      meetingLink: meetingLink || '',
      locationDetails: locationDetails || '',
      interviewer: interviewer || req.user.name,
      notes: notes || '',
      status: 'Scheduled',
    });

    // Update application status to 'Interview'
    application.status = 'Interview';
    application.statusHistory.push({
      status: 'Interview',
      updatedBy: req.user._id,
      note: `Interview scheduled for ${scheduledDate} at ${scheduledTime}`,
      date: new Date(),
    });
    await application.save();

    // Create In-App Notification
    const notif = await Notification.create({
      recipient: application.student,
      sender: req.user._id,
      type: 'interview_scheduled',
      title: 'Interview Scheduled! 📅',
      message: `An interview has been scheduled for "${application.job.title}" on ${new Date(scheduledDate).toLocaleDateString()} at ${scheduledTime}.`,
      link: '/student/interviews',
    });
    sendNotificationToUser(application.student, notif);

    // Send Email notification
    const candidate = await User.findById(application.student);
    if (candidate) {
      sendInterviewScheduledEmail(interview, candidate, application.job, req.user).catch((e) =>
        console.warn('[Email] Interview schedule email failed:', e.message)
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Interview successfully scheduled and candidate notified',
      interview,
    });
  } catch (error) {
    next(error);
  }
};

// Get Student's Interviews
export const getStudentInterviews = async (req, res, next) => {
  try {
    const interviews = await Interview.find({ candidate: req.user._id })
      .populate({
        path: 'job',
        populate: { path: 'company', select: 'name logo location' },
      })
      .populate('recruiter', 'name email')
      .sort({ scheduledDate: 1, scheduledTime: 1 });

    return res.status(200).json({ success: true, count: interviews.length, interviews });
  } catch (error) {
    next(error);
  }
};

// Get Recruiter's Interviews
export const getRecruiterInterviews = async (req, res, next) => {
  try {
    const interviews = await Interview.find({ recruiter: req.user._id })
      .populate({
        path: 'job',
        populate: { path: 'company', select: 'name logo' },
      })
      .populate('candidate', 'name email avatar')
      .sort({ scheduledDate: 1, scheduledTime: 1 });

    return res.status(200).json({ success: true, count: interviews.length, interviews });
  } catch (error) {
    next(error);
  }
};

// Update Interview (Reschedule / Feedback / Cancel)
export const updateInterview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const interview = await Interview.findById(id).populate('job');

    if (!interview) {
      return res.status(404).json({ success: false, message: 'Interview not found' });
    }

    if (req.user.role !== 'admin' && interview.recruiter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this interview' });
    }

    const { status, scheduledDate, scheduledTime, meetingLink, notes, feedback } = req.body;

    if (status) interview.status = status;
    if (scheduledDate) interview.scheduledDate = new Date(scheduledDate);
    if (scheduledTime) interview.scheduledTime = scheduledTime;
    if (meetingLink !== undefined) interview.meetingLink = meetingLink;
    if (notes !== undefined) interview.notes = notes;
    if (feedback !== undefined) interview.feedback = feedback;

    await interview.save();

    if (status || scheduledDate || scheduledTime) {
      const notif = await Notification.create({
        recipient: interview.candidate,
        sender: req.user._id,
        type: 'interview_scheduled',
        title: `Interview ${interview.status}`,
        message: `Your interview for "${interview.job?.title || 'the position'}" was updated (${interview.status}) for ${new Date(interview.scheduledDate).toLocaleDateString()} at ${interview.scheduledTime}.`,
        link: '/student/interviews',
      });
      sendNotificationToUser(interview.candidate, notif);
    }

    return res.status(200).json({
      success: true,
      message: 'Interview updated successfully',
      interview,
    });
  } catch (error) {
    next(error);
  }
};
