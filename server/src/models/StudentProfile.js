import mongoose from 'mongoose';

const certificationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  issuer: { type: String, required: true },
  issueDate: { type: Date },
  credentialUrl: { type: String, default: '' },
});

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  technologies: [{ type: String }],
  link: { type: String, default: '' },
  githubUrl: { type: String, default: '' },
});

const experienceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  company: { type: String, required: true },
  location: { type: String, default: '' },
  startDate: { type: Date },
  endDate: { type: Date },
  current: { type: Boolean, default: false },
  description: { type: String, default: '' },
});

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    phone: { type: String, default: '' },
    college: { type: String, default: '' },
    degree: { type: String, default: '' },
    branch: { type: String, default: '' },
    graduationYear: { type: Number },
    cgpa: { type: Number, min: 0, max: 10 },
    skills: [{ type: String }],
    programmingLanguages: [{ type: String }],
    tools: [{ type: String }],
    certifications: [certificationSchema],
    projects: [projectSchema],
    experience: [experienceSchema],
    github: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    portfolio: { type: String, default: '' },
    resumeUrl: { type: String, default: '' },
    resumeOriginalName: { type: String, default: '' },
    resumeUploadedAt: { type: Date },
    targetRole: {
      type: String,
      default: 'Full Stack Developer',
    },
    profileCompletion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Method to calculate profile completion percentage
studentProfileSchema.methods.calculateCompletion = function () {
  let score = 0;
  const weights = {
    basic: 20, // college, degree, branch, graduationYear, cgpa, phone
    skills: 25, // skills, programmingLanguages, tools
    projects: 20, // projects
    resume: 20, // resumeUrl
    socials: 15, // github or linkedin
  };

  if (this.college && this.degree && this.branch && this.graduationYear && this.cgpa) {
    score += weights.basic;
  } else if (this.college || this.degree) {
    score += weights.basic / 2;
  }

  if (this.skills && this.skills.length >= 3) {
    score += weights.skills;
  } else if (this.skills && this.skills.length > 0) {
    score += weights.skills / 2;
  }

  if (this.projects && this.projects.length >= 1) {
    score += weights.projects;
  }

  if (this.resumeUrl) {
    score += weights.resume;
  }

  if (this.github || this.linkedin || this.portfolio) {
    score += weights.socials;
  }

  this.profileCompletion = Math.min(100, Math.round(score));
  return this.profileCompletion;
};

export const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);
