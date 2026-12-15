import mongoose from 'mongoose';

const recruiterProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
    },
    designation: {
      type: String,
      default: 'Technical Recruiter',
    },
    phone: {
      type: String,
      default: '',
    },
    linkedin: {
      type: String,
      default: '',
    },
    isCompanyAdmin: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const RecruiterProfile = mongoose.model('RecruiterProfile', recruiterProfileSchema);
