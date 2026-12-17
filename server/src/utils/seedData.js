import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { RecruiterProfile } from '../models/RecruiterProfile.js';
import { Company } from '../models/Company.js';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { Interview } from '../models/Interview.js';
import { Notification } from '../models/Notification.js';
import { Resume } from '../models/Resume.js';
import { calculateJobMatch } from '../services/aiService.js';

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/careerbridge_ai');
    console.log('[Seed] Connected to MongoDB. Clearing existing collections...');

    // Clean existing data
    await Promise.all([
      User.deleteMany({}),
      StudentProfile.deleteMany({}),
      RecruiterProfile.deleteMany({}),
      Company.deleteMany({}),
      Job.deleteMany({}),
      Application.deleteMany({}),
      Interview.deleteMany({}),
      Notification.deleteMany({}),
      Resume.deleteMany({}),
    ]);

    console.log('[Seed] Old records purged.');

    // 1. Create Admin
    const admin = await User.create({
      name: 'Dr. Placement Officer',
      email: 'admin@careerbridge.ai',
      password: 'Password@123',
      role: 'admin',
      isVerified: true,
      isActive: true,
    });
    console.log('[Seed] Admin user created.');

    // 2. Create 5 Companies
    const companiesData = [
      {
        name: 'Nexus Cloud Technologies',
        website: 'https://nexuscloud.example.com',
        industry: 'Cloud & Infrastructure',
        description: 'Next-generation hyper-scale distributed cloud and edge computing solutions.',
        location: 'Bangalore, Karnataka',
        size: '500-1000 employees',
        verificationStatus: 'Verified',
        verifiedBy: admin._id,
        verifiedAt: new Date(),
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=60',
      },
      {
        name: 'Apex FinTech Global',
        website: 'https://apexfintech.example.com',
        industry: 'FinTech',
        description: 'Pioneering algorithmic payments, high-frequency banking APIs, and fraud intelligence.',
        location: 'Mumbai, Maharashtra',
        size: '200-500 employees',
        verificationStatus: 'Verified',
        verifiedBy: admin._id,
        verifiedAt: new Date(),
        logo: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=150&auto=format&fit=crop&q=60',
      },
      {
        name: 'Cognitive AI Labs',
        website: 'https://cognitiveailabs.example.com',
        industry: 'Artificial Intelligence',
        description: 'Developing generative models, enterprise agentic workflows, and vision models.',
        location: 'Hyderabad, Telangana',
        size: '50-200 employees',
        verificationStatus: 'Verified',
        verifiedBy: admin._id,
        verifiedAt: new Date(),
        logo: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=150&auto=format&fit=crop&q=60',
      },
      {
        name: 'CyberShield Systems',
        website: 'https://cybershield.example.com',
        industry: 'Cybersecurity',
        description: 'Zero-trust network defense, AI-driven threat mitigation, and automated security audit suites.',
        location: 'Pune, Maharashtra',
        size: '100-250 employees',
        verificationStatus: 'Verified',
        verifiedBy: admin._id,
        verifiedAt: new Date(),
        logo: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=150&auto=format&fit=crop&q=60',
      },
      {
        name: 'Pulse HealthTech',
        website: 'https://pulsehealth.example.com',
        industry: 'HealthTech & SaaS',
        description: 'Modern patient monitoring and diagnostic platforms built with IoT and reactive microservices.',
        location: 'Gurugram, Haryana',
        size: '100-300 employees',
        verificationStatus: 'Verified',
        verifiedBy: admin._id,
        verifiedAt: new Date(),
        logo: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=150&auto=format&fit=crop&q=60',
      },
    ];

    const companies = await Company.insertMany(companiesData);
    console.log(`[Seed] 5 Verified Companies created.`);

    // 3. Create 5 Recruiters
    const recruitersData = [
      { name: 'Sarah Jenkins', email: 'sarah.jenkins@nexuscloud.example.com', company: companies[0]._id, designation: 'Senior Talent Partner' },
      { name: 'Rohan Mehta', email: 'rohan.mehta@apexfintech.example.com', company: companies[1]._id, designation: 'Head of Engineering Campus Hiring' },
      { name: 'Dr. Elena Rostova', email: 'elena.r@cognitiveailabs.example.com', company: companies[2]._id, designation: 'Director of AI Recruitment' },
      { name: 'Vikram Singhania', email: 'vikram.s@cybershield.example.com', company: companies[3]._id, designation: 'Lead Technical Recruiter' },
      { name: 'Ananya Sharma', email: 'ananya.s@pulsehealth.example.com', company: companies[4]._id, designation: 'Talent Acquisition Specialist' },
    ];

    const recruiters = [];
    for (const rec of recruitersData) {
      const user = await User.create({
        name: rec.name,
        email: rec.email,
        password: 'Password@123',
        role: 'recruiter',
        isVerified: true,
        isActive: true,
      });

      await RecruiterProfile.create({
        user: user._id,
        company: rec.company,
        designation: rec.designation,
        phone: '+91 98765 43210',
        isCompanyAdmin: true,
      });

      recruiters.push(user);
    }
    console.log(`[Seed] 5 Recruiters created.`);

    // 4. Create 10 Students with detailed realistic profiles
    const studentsRaw = [
      {
        name: 'Aarav Patel',
        email: 'aarav.patel@student.edu',
        college: 'National Institute of Technology',
        degree: 'B.Tech',
        branch: 'Computer Science & Engineering',
        gradYear: 2025,
        cgpa: 9.1,
        targetRole: 'Full Stack Developer',
        skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express.js', 'MongoDB', 'PostgreSQL', 'Docker', 'REST APIs', 'Git'],
        progLangs: ['JavaScript', 'Python', 'C++'],
        tools: ['Git', 'Docker', 'VS Code', 'Postman'],
      },
      {
        name: 'Priya Sharma',
        email: 'priya.sharma@student.edu',
        college: 'Indian Institute of Information Technology',
        degree: 'B.Tech',
        branch: 'Information Technology',
        gradYear: 2025,
        cgpa: 8.8,
        targetRole: 'AI/ML Engineer',
        skills: ['Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-Learn', 'Pandas', 'NumPy', 'SQL'],
        progLangs: ['Python', 'SQL', 'R'],
        tools: ['Jupyter', 'Git', 'Google Colab', 'Docker'],
      },
      {
        name: 'Rohan Verma',
        email: 'rohan.verma@student.edu',
        college: 'Delhi Technological University',
        degree: 'B.Tech',
        branch: 'Computer Science',
        gradYear: 2025,
        cgpa: 8.4,
        targetRole: 'DevOps Engineer',
        skills: ['Docker', 'Kubernetes', 'AWS', 'Linux', 'Terraform', 'CI/CD', 'GitHub Actions', 'Python', 'Bash', 'Git'],
        progLangs: ['Python', 'Bash', 'Go'],
        tools: ['Docker', 'Kubernetes', 'Terraform', 'AWS Console', 'Prometheus'],
      },
      {
        name: 'Sneha Kulkarni',
        email: 'sneha.k@student.edu',
        college: 'College of Engineering Pune',
        degree: 'B.Tech',
        branch: 'Electronics & Telecommunication',
        gradYear: 2025,
        cgpa: 8.2,
        targetRole: 'Software Developer',
        skills: ['Java', 'Spring Boot', 'Data Structures', 'Algorithms', 'SQL', 'Hibernate', 'REST APIs', 'Microservices'],
        progLangs: ['Java', 'C++', 'SQL'],
        tools: ['IntelliJ IDEA', 'Git', 'Maven', 'Postman'],
      },
      {
        name: 'Aditya Nair',
        email: 'aditya.nair@student.edu',
        college: 'Vellore Institute of Technology',
        degree: 'B.Tech',
        branch: 'Computer Science',
        gradYear: 2025,
        cgpa: 7.9,
        targetRole: 'Cloud Engineer',
        skills: ['AWS', 'Azure', 'Linux', 'Docker', 'Python', 'Networking', 'CloudFormation', 'Terraform'],
        progLangs: ['Python', 'JavaScript', 'Bash'],
        tools: ['AWS', 'Azure', 'Git', 'Linux'],
      },
      {
        name: 'Kavita Iyer',
        email: 'kavita.iyer@student.edu',
        college: 'PSG College of Technology',
        degree: 'B.Tech',
        branch: 'Data Science',
        gradYear: 2025,
        cgpa: 8.9,
        targetRole: 'Data Analyst',
        skills: ['SQL', 'Python', 'Pandas', 'NumPy', 'Power BI', 'Tableau', 'Excel', 'Statistics', 'Data Visualization'],
        progLangs: ['Python', 'SQL', 'R'],
        tools: ['Power BI', 'Tableau', 'Excel', 'Jupyter'],
      },
      {
        name: 'Karan Malhotra',
        email: 'karan.m@student.edu',
        college: 'Thapar Institute of Engineering',
        degree: 'B.Tech',
        branch: 'Cybersecurity',
        gradYear: 2025,
        cgpa: 8.6,
        targetRole: 'Cybersecurity Engineer',
        skills: ['Network Security', 'Ethical Hacking', 'Linux', 'Penetration Testing', 'Wireshark', 'Python', 'SIEM', 'Cryptography'],
        progLangs: ['Python', 'Bash', 'C'],
        tools: ['Wireshark', 'Metasploit', 'Burp Suite', 'Kali Linux'],
      },
      {
        name: 'Ananya Deshmukh',
        email: 'ananya.d@student.edu',
        college: 'Birla Institute of Technology',
        degree: 'B.Tech',
        branch: 'Information Technology',
        gradYear: 2026,
        cgpa: 8.5,
        targetRole: 'Full Stack Developer',
        skills: ['React', 'Next.js', 'TypeScript', 'Node.js', 'Tailwind CSS', 'PostgreSQL', 'Prisma', 'REST APIs'],
        progLangs: ['JavaScript', 'TypeScript', 'Python'],
        tools: ['VS Code', 'Git', 'Figma', 'Postman'],
      },
      {
        name: 'Devansh Joshi',
        email: 'devansh.j@student.edu',
        college: 'Manipal Institute of Technology',
        degree: 'B.Tech',
        branch: 'Computer Science',
        gradYear: 2025,
        cgpa: 7.7,
        targetRole: 'Software Developer',
        skills: ['C++', 'Data Structures', 'Algorithms', 'OOP', 'SQL', 'Git', 'Linux', 'System Design'],
        progLangs: ['C++', 'Python', 'SQL'],
        tools: ['Git', 'GDB', 'VS Code'],
      },
      {
        name: 'Meera Sen',
        email: 'meera.sen@student.edu',
        college: 'Jadavpur University',
        degree: 'B.Tech',
        branch: 'Computer Science & Technology',
        gradYear: 2025,
        cgpa: 9.3,
        targetRole: 'AI/ML Engineer',
        skills: ['Python', 'Machine Learning', 'NLP', 'Hugging Face', 'Transformers', 'PyTorch', 'Data Structures', 'Git'],
        progLangs: ['Python', 'C++', 'Java'],
        tools: ['PyTorch', 'HuggingFace', 'Jupyter', 'Git'],
      },
    ];

    const studentUsers = [];
    const studentProfiles = [];

    for (const raw of studentsRaw) {
      const user = await User.create({
        name: raw.name,
        email: raw.email,
        password: 'Password@123',
        role: 'student',
        isVerified: true,
        isActive: true,
      });

      const profile = await StudentProfile.create({
        user: user._id,
        phone: '+91 91234 56789',
        college: raw.college,
        degree: raw.degree,
        branch: raw.branch,
        graduationYear: raw.gradYear,
        cgpa: raw.cgpa,
        skills: raw.skills,
        programmingLanguages: raw.progLangs,
        tools: raw.tools,
        targetRole: raw.targetRole,
        github: `https://github.com/${raw.name.toLowerCase().replace(' ', '')}`,
        linkedin: `https://linkedin.com/in/${raw.name.toLowerCase().replace(' ', '-')}`,
        portfolio: `https://${raw.name.toLowerCase().replace(' ', '')}.dev`,
        projects: [
          {
            title: 'Enterprise Distributed Task Scheduler',
            description: 'Scalable microservice job queue handling over 5,000 tasks/second with Redis and RabbitMQ.',
            technologies: ['Node.js', 'Redis', 'Docker', 'Express'],
            link: 'https://demo-scheduler.example.com',
            githubUrl: 'https://github.com/project-scheduler',
          },
          {
            title: 'Real-Time Collaborative Code Editor',
            description: 'WebRTC and operational transform-backed in-browser coding platform with syntax highlighting.',
            technologies: ['React', 'WebSockets', 'Tailwind CSS', 'Node.js'],
            link: 'https://demo-code.example.com',
            githubUrl: 'https://github.com/project-editor',
          },
        ],
        certifications: [
          {
            name: 'AWS Certified Cloud Practitioner',
            issuer: 'Amazon Web Services',
            issueDate: new Date('2024-06-15'),
            credentialUrl: 'https://aws.amazon.com/verify/12345',
          },
        ],
        experience: [
          {
            title: 'Software Engineering Intern',
            company: 'TechCraft Solutions',
            location: 'Bangalore, India (Remote)',
            startDate: new Date('2024-05-01'),
            endDate: new Date('2024-07-31'),
            current: false,
            description: 'Developed responsive user interfaces and optimized backend API endpoints resulting in 25% lower latency.',
          },
        ],
      });

      profile.calculateCompletion();
      await profile.save();

      // Create primary ATS resume for each student
      await Resume.create({
        user: user._id,
        title: `${user.name} - ATS Optimized Resume`,
        personalInfo: {
          fullName: user.name,
          email: user.email,
          phone: profile.phone,
          linkedin: profile.linkedin,
          github: profile.github,
          portfolio: profile.portfolio,
          summary: `High-achieving ${raw.branch} graduate focused on ${raw.targetRole} opportunities. Proven track record in rapid software development and system architecture.`,
        },
        education: [
          {
            institution: profile.college,
            degree: `${profile.degree} in ${profile.branch}`,
            fieldOfStudy: profile.branch,
            startDate: '2021',
            endDate: profile.graduationYear.toString(),
            gpa: `${profile.cgpa} / 10.0`,
          },
        ],
        skills: profile.skills,
        projects: profile.projects,
        experience: profile.experience,
        certifications: [{ name: 'AWS Cloud Foundations', issuer: 'Amazon Web Services', year: '2024' }],
        achievements: [
          'First Place - National Level Tech Hackathon 2024',
          'Authored high-impact tech tutorials with 10k+ readers',
        ],
        atsScore: 88,
        isPrimary: true,
      });

      studentUsers.push(user);
      studentProfiles.push(profile);
    }
    console.log(`[Seed] 10 Student Profiles with ATS Resumes created.`);

    // 5. Create 15 Full-Time Jobs
    const jobsList = [
      {
        title: 'Full Stack Software Engineer',
        company: companies[0]._id,
        postedBy: recruiters[0]._id,
        jobType: 'Full-time',
        location: 'Bangalore, Karnataka',
        workMode: 'Hybrid',
        salary: { min: 12, max: 18, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'REST APIs', 'Git'],
        preferredSkills: ['Docker', 'TypeScript', 'AWS'],
        deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        openings: 5,
        description: 'Build mission-critical microservices and frontend dashboards for our global cloud infrastructure.',
      },
      {
        title: 'Cloud DevOps Specialist',
        company: companies[0]._id,
        postedBy: recruiters[0]._id,
        jobType: 'Full-time',
        location: 'Bangalore, Karnataka',
        workMode: 'Remote',
        salary: { min: 14, max: 20, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Docker', 'Kubernetes', 'AWS', 'Linux', 'CI/CD', 'Terraform'],
        preferredSkills: ['Prometheus', 'Python', 'Bash'],
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Design automated delivery pipelines and manage multi-region Kubernetes clusters.',
      },
      {
        title: 'Backend Systems Engineer (Java)',
        company: companies[1]._id,
        postedBy: recruiters[1]._id,
        jobType: 'Full-time',
        location: 'Mumbai, Maharashtra',
        workMode: 'On-site',
        salary: { min: 15, max: 22, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Java', 'Spring Boot', 'SQL', 'Data Structures', 'Microservices', 'Git'],
        preferredSkills: ['Kafka', 'Redis', 'Docker'],
        deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        openings: 4,
        description: 'Develop low-latency transactional trading feeds and payment settlement engines.',
      },
      {
        title: 'Quantitative Data Analyst',
        company: companies[1]._id,
        postedBy: recruiters[1]._id,
        jobType: 'Full-time',
        location: 'Mumbai, Maharashtra',
        workMode: 'Hybrid',
        salary: { min: 10, max: 16, currency: 'INR', period: 'LPA' },
        experience: '0-1 years',
        requiredSkills: ['SQL', 'Python', 'Pandas', 'Power BI', 'Statistics', 'Data Visualization'],
        preferredSkills: ['Tableau', 'R', 'Excel'],
        deadline: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
        openings: 2,
        description: 'Extract business intelligence from transaction streams and present actionable dashboards to leadership.',
      },
      {
        title: 'Associate Machine Learning Engineer',
        company: companies[2]._id,
        postedBy: recruiters[2]._id,
        jobType: 'Full-time',
        location: 'Hyderabad, Telangana',
        workMode: 'Hybrid',
        salary: { min: 16, max: 24, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-Learn'],
        preferredSkills: ['NLP', 'MLOps', 'Docker'],
        deadline: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Train and fine-tune foundation models and integrate generative capabilities into enterprise products.',
      },
      {
        title: 'NLP Research Engineer',
        company: companies[2]._id,
        postedBy: recruiters[2]._id,
        jobType: 'Full-time',
        location: 'Hyderabad, Telangana',
        workMode: 'Remote',
        salary: { min: 18, max: 26, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Python', 'NLP', 'PyTorch', 'Transformers', 'Data Structures'],
        preferredSkills: ['Hugging Face', 'LangChain', 'Vector DBs'],
        deadline: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
        openings: 2,
        description: 'Pioneer advanced conversational AI architectures with retrieval-augmented generation (RAG).',
      },
      {
        title: 'Cybersecurity Analyst (SOC / Threat Hunter)',
        company: companies[3]._id,
        postedBy: recruiters[3]._id,
        jobType: 'Full-time',
        location: 'Pune, Maharashtra',
        workMode: 'On-site',
        salary: { min: 11, max: 17, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Network Security', 'Linux', 'Ethical Hacking', 'SIEM', 'Wireshark', 'Python'],
        preferredSkills: ['Penetration Testing', 'Firewalls'],
        deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        openings: 4,
        description: 'Protect enterprise infrastructure through active perimeter monitoring, threat analysis, and incident triage.',
      },
      {
        title: 'Information Security Engineer',
        company: companies[3]._id,
        postedBy: recruiters[3]._id,
        jobType: 'Full-time',
        location: 'Pune, Maharashtra',
        workMode: 'Hybrid',
        salary: { min: 13, max: 19, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Cryptography', 'Network Security', 'Linux', 'Vulnerability Assessment', 'Python'],
        preferredSkills: ['Docker', 'AWS Security', 'Bash'],
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        openings: 2,
        description: 'Perform penetration testing, security compliance evaluations, and vulnerability assessments.',
      },
      {
        title: 'Frontend React Developer',
        company: companies[4]._id,
        postedBy: recruiters[4]._id,
        jobType: 'Full-time',
        location: 'Gurugram, Haryana',
        workMode: 'Hybrid',
        salary: { min: 9, max: 15, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['JavaScript', 'TypeScript', 'React', 'HTML5', 'CSS3', 'Tailwind CSS', 'Git'],
        preferredSkills: ['Next.js', 'Redux', 'Unit Testing'],
        deadline: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
        openings: 5,
        description: 'Craft intuitive, accessible patient and doctor web portals with smooth responsive interactions.',
      },
      {
        title: 'Backend API Engineer (Node.js)',
        company: companies[4]._id,
        postedBy: recruiters[4]._id,
        jobType: 'Full-time',
        location: 'Gurugram, Haryana',
        workMode: 'Remote',
        salary: { min: 11, max: 16, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Node.js', 'Express.js', 'MongoDB', 'REST APIs', 'Git', 'JWT'],
        preferredSkills: ['PostgreSQL', 'Docker', 'Redis'],
        deadline: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Design and maintain high-volume healthcare APIs adhering to stringent compliance standards.',
      },
      {
        title: 'Core C++ Software Developer',
        company: companies[0]._id,
        postedBy: recruiters[0]._id,
        jobType: 'Full-time',
        location: 'Bangalore, Karnataka',
        workMode: 'On-site',
        salary: { min: 14, max: 21, currency: 'INR', period: 'LPA' },
        experience: '0-1 years',
        requiredSkills: ['C++', 'Data Structures', 'Algorithms', 'OOP', 'Linux', 'Git'],
        preferredSkills: ['Multi-threading', 'System Design', 'GDB'],
        deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        openings: 4,
        description: 'Engineer high-performance storage engine algorithms and caching layers.',
      },
      {
        title: 'Site Reliability Engineer (SRE)',
        company: companies[1]._id,
        postedBy: recruiters[1]._id,
        jobType: 'Full-time',
        location: 'Mumbai, Maharashtra',
        workMode: 'Hybrid',
        salary: { min: 13, max: 19, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Linux', 'Docker', 'Kubernetes', 'Python', 'CI/CD', 'Git'],
        preferredSkills: ['Prometheus', 'Grafana', 'Terraform'],
        deadline: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000),
        openings: 2,
        description: 'Guarantee 99.99% uptime for core banking transaction gateways.',
      },
      {
        title: 'AI Solutions Engineer',
        company: companies[2]._id,
        postedBy: recruiters[2]._id,
        jobType: 'Full-time',
        location: 'Hyderabad, Telangana',
        workMode: 'Remote',
        salary: { min: 15, max: 22, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Python', 'Machine Learning', 'REST APIs', 'FastAPI', 'Docker', 'Git'],
        preferredSkills: ['PyTorch', 'Vector Databases', 'AWS'],
        deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Deploy AI models into enterprise production with low inference latency and robust monitoring.',
      },
      {
        title: 'Full Stack Web Developer (MERN)',
        company: companies[3]._id,
        postedBy: recruiters[3]._id,
        jobType: 'Full-time',
        location: 'Pune, Maharashtra',
        workMode: 'Hybrid',
        salary: { min: 10, max: 15, currency: 'INR', period: 'LPA' },
        experience: '0-1 years',
        requiredSkills: ['JavaScript', 'React', 'Node.js', 'Express.js', 'MongoDB', 'Tailwind CSS'],
        preferredSkills: ['TypeScript', 'Git', 'REST APIs'],
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Build modern dashboards for cybersecurity vulnerability tracking and incident management.',
      },
      {
        title: 'Quality Assurance & Test Automation Engineer',
        company: companies[4]._id,
        postedBy: recruiters[4]._id,
        jobType: 'Full-time',
        location: 'Gurugram, Haryana',
        workMode: 'Hybrid',
        salary: { min: 8, max: 13, currency: 'INR', period: 'LPA' },
        experience: '0-2 years',
        requiredSkills: ['Python', 'Selenium', 'Unit Testing', 'REST APIs', 'Git', 'SQL'],
        preferredSkills: ['Cypress', 'Postman', 'CI/CD'],
        deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Develop automated test frameworks to guarantee the reliability of healthcare software systems.',
      },
    ];

    // 6. Create 10 Internships
    const internshipsList = [
      {
        title: 'Full Stack Development Intern',
        company: companies[0]._id,
        postedBy: recruiters[0]._id,
        jobType: 'Internship',
        location: 'Bangalore, Karnataka',
        workMode: 'Hybrid',
        stipend: { amount: 35000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['JavaScript', 'React', 'Node.js', 'Git', 'HTML5', 'CSS3'],
        preferredSkills: ['MongoDB', 'Tailwind CSS'],
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        openings: 6,
        description: '6-month paid internship with potential PPO (Pre-Placement Offer). Work with core product engineers.',
      },
      {
        title: 'Cloud & Infrastructure Intern',
        company: companies[0]._id,
        postedBy: recruiters[0]._id,
        jobType: 'Internship',
        location: 'Bangalore, Karnataka',
        workMode: 'Remote',
        stipend: { amount: 40000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['Linux', 'Docker', 'AWS', 'Git', 'Bash'],
        preferredSkills: ['Kubernetes', 'Python'],
        deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        openings: 4,
        description: 'Hands-on cloud orchestration, Docker containerization, and automated scripts.',
      },
      {
        title: 'FinTech Software Engineering Intern',
        company: companies[1]._id,
        postedBy: recruiters[1]._id,
        jobType: 'Internship',
        location: 'Mumbai, Maharashtra',
        workMode: 'On-site',
        stipend: { amount: 45000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['Java', 'Data Structures', 'SQL', 'Algorithms', 'OOP'],
        preferredSkills: ['Spring Boot', 'Git'],
        deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        openings: 5,
        description: 'Work alongside senior algorithmic engineers on high-speed transaction infrastructure.',
      },
      {
        title: 'Data Science & BI Intern',
        company: companies[1]._id,
        postedBy: recruiters[1]._id,
        jobType: 'Internship',
        location: 'Mumbai, Maharashtra',
        workMode: 'Hybrid',
        stipend: { amount: 30000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['Python', 'SQL', 'Pandas', 'Power BI', 'Statistics'],
        preferredSkills: ['NumPy', 'Tableau'],
        deadline: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Analyze real-world transactional trends and construct visual KPI telemetry.',
      },
      {
        title: 'Computer Vision & Deep Learning Intern',
        company: companies[2]._id,
        postedBy: recruiters[2]._id,
        jobType: 'Internship',
        location: 'Hyderabad, Telangana',
        workMode: 'Hybrid',
        stipend: { amount: 50000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['Python', 'PyTorch', 'Machine Learning', 'Computer Vision', 'OpenCV'],
        preferredSkills: ['TensorFlow', 'Deep Learning'],
        deadline: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
        openings: 4,
        description: 'Research and prototype edge neural networks for object detection and visual synthesis.',
      },
      {
        title: 'Generative AI Research Intern',
        company: companies[2]._id,
        postedBy: recruiters[2]._id,
        jobType: 'Internship',
        location: 'Hyderabad, Telangana',
        workMode: 'Remote',
        stipend: { amount: 45000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['Python', 'NLP', 'PyTorch', 'Transformers', 'Git'],
        preferredSkills: ['Hugging Face', 'LangChain'],
        deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Explore prompt fine-tuning, retrieval techniques, and agentic workflows.',
      },
      {
        title: 'Security Operations & Ethical Hacking Intern',
        company: companies[3]._id,
        postedBy: recruiters[3]._id,
        jobType: 'Internship',
        location: 'Pune, Maharashtra',
        workMode: 'On-site',
        stipend: { amount: 32000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['Linux', 'Network Security', 'Ethical Hacking', 'Wireshark', 'Python'],
        preferredSkills: ['Burp Suite', 'Penetration Testing'],
        deadline: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
        openings: 4,
        description: 'Hands-on vulnerability scanning, threat intelligence reviews, and sandbox security testing.',
      },
      {
        title: 'Frontend UI/UX Engineering Intern',
        company: companies[4]._id,
        postedBy: recruiters[4]._id,
        jobType: 'Internship',
        location: 'Gurugram, Haryana',
        workMode: 'Hybrid',
        stipend: { amount: 28000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['React', 'JavaScript', 'HTML5', 'CSS3', 'Tailwind CSS', 'Git'],
        preferredSkills: ['Figma', 'TypeScript'],
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        openings: 4,
        description: 'Transform Figma design systems into pixel-perfect, accessible React components.',
      },
      {
        title: 'Backend API Development Intern',
        company: companies[4]._id,
        postedBy: recruiters[4]._id,
        jobType: 'Internship',
        location: 'Gurugram, Haryana',
        workMode: 'Remote',
        stipend: { amount: 30000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['Node.js', 'Express.js', 'MongoDB', 'REST APIs', 'Git'],
        preferredSkills: ['Postman', 'Docker'],
        deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Implement secure RESTful APIs with database schemas and automated validation.',
      },
      {
        title: 'Software Development Engineer in Test (SDET) Intern',
        company: companies[0]._id,
        postedBy: recruiters[0]._id,
        jobType: 'Internship',
        location: 'Bangalore, Karnataka',
        workMode: 'Hybrid',
        stipend: { amount: 32000, period: 'per month' },
        experience: 'Freshers welcome',
        requiredSkills: ['Java', 'Selenium', 'SQL', 'Git', 'Data Structures'],
        preferredSkills: ['Postman', 'Linux'],
        deadline: new Date(Date.now() + 22 * 24 * 60 * 60 * 1000),
        openings: 3,
        description: 'Write end-to-end regression suites and automated integration tests for cloud platforms.',
      },
    ];

    const allJobsToInsert = [...jobsList, ...internshipsList].map((j) => ({
      ...j,
      status: 'Active',
      approvalStatus: 'Approved',
      requirements: [
        'Strong problem-solving ability and computer science fundamentals.',
        'Hands-on experience with version control (Git).',
        'Effective communication and collaborative mindset.',
      ],
      responsibilities: [
        'Collaborate with product and engineering teams on high-availability features.',
        'Write clean, documented, and well-tested code.',
        'Participate in design discussions and peer code reviews.',
      ],
    }));

    const createdJobs = await Job.insertMany(allJobsToInsert);
    const companyNameMap = new Map(companies.map((c) => [c._id.toString(), c.name]));
    console.log(`[Seed] 15 Full-Time Jobs + 10 Internships created (Total: ${createdJobs.length}).`);

    // 7. Create Sample Applications with varied statuses
    const statuses = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];
    const createdApplications = [];

    // Distribute applications among students
    for (let i = 0; i < studentUsers.length; i++) {
      const student = studentUsers[i];
      const profile = studentProfiles[i];

      // Each student applies to 2-3 jobs
      const jobsToApply = [
        createdJobs[i % createdJobs.length],
        createdJobs[(i + 3) % createdJobs.length],
        createdJobs[(i + 7) % createdJobs.length],
      ];

      for (let j = 0; j < jobsToApply.length; j++) {
        const job = jobsToApply[j];
        const status = statuses[(i + j) % statuses.length];

        const match = calculateJobMatch(job, profile);

        const application = await Application.create({
          job: job._id,
          student: student._id,
          studentProfile: profile._id,
          status,
          resumeUrl: profile.resumeUrl || '/uploads/sample-resume.pdf',
          coverLetter: `I am enthusiastic about the ${job.title} position at ${companyNameMap.get(job.company.toString()) || 'your company'}. My academic background and hands-on skills in ${profile.skills.slice(0, 3).join(', ')} align closely with your requirements.`,
          matchScore: match.matchScore,
          matchDetails: {
            skillScore: Math.round(match.matchScore * 0.7),
            matchedSkills: match.matchedSkills,
            missingSkills: match.missingSkills,
            reasons: match.reasons,
            improvementTips: match.improvementTips,
          },
          statusHistory: [
            {
              status: 'Applied',
              updatedBy: student._id,
              note: 'Application successfully received.',
              date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
            },
            ...(status !== 'Applied'
              ? [
                  {
                    status,
                    updatedBy: job.postedBy,
                    note: `Profile screened and advanced to ${status}.`,
                    date: new Date(),
                  },
                ]
              : []),
          ],
        });

        createdApplications.push(application);
        await Job.findByIdAndUpdate(job._id, { $inc: { applicantsCount: 1 } });
      }
    }
    console.log(`[Seed] ${createdApplications.length} Applications created.`);

    // 8. Create Sample Interviews for applications in 'Interview' status
    const interviewApps = createdApplications.filter((a) => a.status === 'Interview');
    for (let idx = 0; idx < interviewApps.length; idx++) {
      const app = interviewApps[idx];
      const job = createdJobs.find((j) => j._id.toString() === app.job.toString());

      await Interview.create({
        application: app._id,
        job: job._id,
        candidate: app.student,
        recruiter: job.postedBy,
        interviewType: idx % 2 === 0 ? 'Online' : 'Phone',
        scheduledDate: new Date(Date.now() + (idx + 1) * 2 * 24 * 60 * 60 * 1000),
        scheduledTime: '11:00 AM - 11:45 AM IST',
        meetingLink: 'https://meet.google.com/xyz-career-bridge',
        interviewer: 'Technical Hiring Lead',
        notes: 'Please be prepared to discuss project architectures and live coding in JavaScript/Python.',
        status: 'Scheduled',
      });
    }
    console.log(`[Seed] ${interviewApps.length} Scheduled Interviews created.`);

    // 9. Create Sample Notifications
    for (const student of studentUsers.slice(0, 5)) {
      await Notification.create({
        recipient: student._id,
        type: 'interview_scheduled',
        title: 'Interview Confirmed! 📅',
        message: 'Your technical interview has been scheduled. Check your dashboard for details.',
        link: '/student/interviews',
      });
      await Notification.create({
        recipient: student._id,
        type: 'job_recommendation',
        title: 'New High Match Opening ⭐',
        message: 'A new opening with a 92% skill match was posted by Nexus Cloud Technologies.',
        link: '/jobs',
      });
    }

    console.log('[Seed] Sample Notifications created.');
    console.log('============================================');
    console.log('DATABASE SEEDED SUCCESSFULLY!');
    console.log('Sample Accounts Created:');
    console.log('Admin:');
    console.log('  Email:    admin@careerbridge.ai');
    console.log('  Password: Password@123');
    console.log('Recruiter (Example):');
    console.log('  Email:    sarah.jenkins@nexuscloud.example.com');
    console.log('  Password: Password@123');
    console.log('Student (Example):');
    console.log('  Email:    aarav.patel@student.edu');
    console.log('  Password: Password@123');
    console.log('============================================');

    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error seeding database:', error);
    process.exit(1);
  }
};

seed();
