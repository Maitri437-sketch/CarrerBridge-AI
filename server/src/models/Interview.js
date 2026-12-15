import mongoose from 'mongoose';

const interviewSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    interviewType: {
      type: String,
      enum: ['Online', 'Phone', 'In-person'],
      default: 'Online',
    },
    scheduledDate: {
      type: Date,
      required: [true, 'Interview date is required'],
    },
    scheduledTime: {
      type: String,
      required: [true, 'Interview time is required'],
    },
    meetingLink: {
      type: String,
      default: '',
    },
    locationDetails: {
      type: String,
      default: '',
    },
    interviewer: {
      type: String,
      default: 'Hiring Team',
    },
    notes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled', 'Rescheduled'],
      default: 'Scheduled',
    },
    feedback: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export const Interview = mongoose.model('Interview', interviewSchema);
