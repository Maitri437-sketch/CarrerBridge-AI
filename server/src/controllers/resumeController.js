import { Resume } from '../models/Resume.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { analyzeResumeFallback } from '../services/aiService.js';
import fs from 'fs';
import pdf from 'pdf-parse/lib/pdf-parse.js';

// Get Current User's Resume
export const getMyResume = async (req, res, next) => {
  try {
    let resume = await Resume.findOne({ user: req.user._id, isPrimary: true });

    if (!resume) {
      // Initialize with student profile info if available
      const profile = await StudentProfile.findOne({ user: req.user._id });

      resume = await Resume.create({
        user: req.user._id,
        title: `${req.user.name}'s Professional Resume`,
        personalInfo: {
          fullName: req.user.name,
          email: req.user.email,
          phone: profile?.phone || '',
          linkedin: profile?.linkedin || '',
          github: profile?.github || '',
          portfolio: profile?.portfolio || '',
          summary: 'Motivated technology graduate with hands-on project experience in modern software architectures, seeking to contribute to high-impact engineering teams.',
        },
        education: profile?.college
          ? [
              {
                institution: profile.college,
                degree: profile.degree || 'B.Tech',
                fieldOfStudy: profile.branch || 'Computer Science',
                startDate: '2021',
                endDate: profile.graduationYear?.toString() || '2025',
                gpa: profile.cgpa ? `${profile.cgpa} / 10` : '',
              },
            ]
          : [],
        skills: profile?.skills?.length
          ? profile.skills
          : ['JavaScript', 'React', 'Node.js', 'Express.js', 'MongoDB', 'Git', 'REST APIs'],
        projects: profile?.projects?.length
          ? profile.projects.map((p) => ({
              title: p.title,
              description: p.description,
              technologies: p.technologies,
              link: p.link || p.githubUrl,
            }))
          : [],
        experience: profile?.experience?.length
          ? profile.experience.map((e) => ({
              company: e.company,
              role: e.title,
              location: e.location,
              startDate: e.startDate ? new Date(e.startDate).getFullYear().toString() : '',
              endDate: e.endDate ? new Date(e.endDate).getFullYear().toString() : 'Present',
              current: e.current,
              description: e.description,
            }))
          : [],
        certifications: profile?.certifications?.length
          ? profile.certifications.map((c) => ({
              name: c.name,
              issuer: c.issuer,
              year: c.issueDate ? new Date(c.issueDate).getFullYear().toString() : '',
            }))
          : [],
        achievements: [
          'Ranked in the top 5% of department cohort for academic performance',
          'Finalist in University Hackathon with a collaborative web application',
        ],
        atsScore: 82,
      });
    }

    return res.status(200).json({ success: true, resume });
  } catch (error) {
    next(error);
  }
};

// Save / Update Resume
export const saveResume = async (req, res, next) => {
  try {
    const { title, personalInfo, education, experience, projects, skills, certifications, achievements } = req.body;

    let resume = await Resume.findOne({ user: req.user._id, isPrimary: true });
    if (!resume) {
      resume = new Resume({ user: req.user._id, isPrimary: true });
    }

    if (title) resume.title = title;
    if (personalInfo) resume.personalInfo = personalInfo;
    if (education) resume.education = education;
    if (experience) resume.experience = experience;
    if (projects) resume.projects = projects;
    if (skills) resume.skills = skills;
    if (certifications) resume.certifications = certifications;
    if (achievements) resume.achievements = achievements;

    // Run fallback analysis to compute ATS score
    const resumeText = JSON.stringify({
      personalInfo: resume.personalInfo,
      education: resume.education,
      experience: resume.experience,
      projects: resume.projects,
      skills: resume.skills,
      certifications: resume.certifications,
      achievements: resume.achievements,
    });

    const analysis = analyzeResumeFallback(resumeText, resume);
    resume.atsScore = analysis.atsCompatibility || 80;

    await resume.save();

    // Also sync skills with student profile if needed
    if (skills && skills.length) {
      await StudentProfile.findOneAndUpdate(
        { user: req.user._id },
        { $addToSet: { skills: { $each: skills } } }
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Resume saved successfully',
      resume,
      analysis,
    });
  } catch (error) {
    next(error);
  }
};

// Upload Existing PDF and Parse Text
export const uploadExistingPdf = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a PDF file' });
    }

    const filePath = req.file.path;
    const dataBuffer = fs.readFileSync(filePath);
    const pdfData = await pdf(dataBuffer);
    const extractedText = pdfData.text || '';

    // Quick regex parsing to detect common sections
    const emailMatch = extractedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const phoneMatch = extractedText.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
    const linkedinMatch = extractedText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
    const githubMatch = extractedText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

    return res.status(200).json({
      success: true,
      message: 'PDF parsed successfully',
      extractedText,
      detectedInfo: {
        email: emailMatch ? emailMatch[0] : '',
        phone: phoneMatch ? phoneMatch[0] : '',
        linkedin: linkedinMatch ? linkedinMatch[0] : '',
        github: githubMatch ? githubMatch[0] : '',
      },
      fileUrl: `/uploads/${req.file.filename}`,
    });
  } catch (error) {
    next(error);
  }
};
