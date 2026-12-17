// AI Service with resilient fallback engine

const ROLE_TAXONOMY = {
  'Software Developer': [
    'Data Structures', 'Algorithms', 'Java', 'Python', 'C++', 'Git', 'OOP', 'SQL', 'System Design', 'Unit Testing', 'REST APIs'
  ],
  'Full Stack Developer': [
    'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express.js', 'MongoDB', 'PostgreSQL', 'HTML5', 'CSS3', 'Tailwind CSS', 'REST APIs', 'Git', 'Docker'
  ],
  'Cloud Engineer': [
    'AWS', 'Azure', 'GCP', 'Linux', 'Terraform', 'Docker', 'Kubernetes', 'CI/CD', 'Networking', 'Cloud Security', 'Python', 'Bash'
  ],
  'DevOps Engineer': [
    'Docker', 'Kubernetes', 'Jenkins', 'GitHub Actions', 'Terraform', 'Ansible', 'Linux', 'AWS', 'Monitoring', 'Prometheus', 'Grafana', 'Git', 'Bash'
  ],
  'Data Analyst': [
    'SQL', 'Python', 'Pandas', 'NumPy', 'Power BI', 'Tableau', 'Excel', 'Statistics', 'Data Visualization', 'Data Cleaning', 'R'
  ],
  'AI/ML Engineer': [
    'Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-Learn', 'NLP', 'Computer Vision', 'Mathematics', 'Linear Algebra', 'MLOps', 'SQL'
  ],
  'Cybersecurity Engineer': [
    'Network Security', 'Linux', 'Ethical Hacking', 'Penetration Testing', 'SIEM', 'Cryptography', 'Firewalls', 'Wireshark', 'Python', 'Security Compliance', 'Vulnerability Assessment'
  ]
};

const ACTION_VERBS = [
  'developed', 'engineered', 'built', 'designed', 'implemented', 'optimized', 'architected',
  'spearheaded', 'orchestrated', 'streamlined', 'deployed', 'maintained', 'analyzed', 'automated',
  'collaborated', 'scaled', 'refactored', 'resolved', 'delivered', 'integrated', 'accelerated'
];

const SKILL_KEYWORDS_POOL = [
  'javascript', 'typescript', 'react', 'node.js', 'nodejs', 'express', 'mongodb', 'sql', 'mysql',
  'postgresql', 'python', 'java', 'c++', 'c#', 'aws', 'docker', 'kubernetes', 'git', 'github',
  'html', 'css', 'tailwind', 'redux', 'graphql', 'rest api', 'ci/cd', 'linux', 'data structures',
  'algorithms', 'machine learning', 'deep learning', 'pandas', 'numpy', 'pytorch', 'tensorflow',
  'tableau', 'power bi', 'cybersecurity', 'testing', 'jest', 'agile', 'scrum'
];

// Fallback Resume Analyzer
export const analyzeResumeFallback = (text = '', structuredData = null) => {
  const normalizedText = (text + ' ' + JSON.stringify(structuredData || '')).toLowerCase();
  
  // Detect skills
  const detectedSkills = SKILL_KEYWORDS_POOL.filter((skill) =>
    normalizedText.includes(skill.toLowerCase())
  ).map((s) => s.charAt(0).toUpperCase() + s.slice(1));

  // Detect action verbs
  const foundVerbs = ACTION_VERBS.filter((verb) => normalizedText.includes(verb));

  // Compute metrics
  let score = 50;
  const strengths = [];
  const weakSections = [];
  const formattingIssues = [];
  const improvementSuggestions = [];

  // Skill variety
  if (detectedSkills.length >= 8) {
    score += 18;
    strengths.push(`Rich technical skills identified (${detectedSkills.length} key competencies detected)`);
  } else if (detectedSkills.length >= 4) {
    score += 10;
    strengths.push('Moderate skill breadth detected');
    improvementSuggestions.push('Add more specific libraries, cloud tools, and frameworks relevant to your target role');
  } else {
    weakSections.push('Skills section appears sparse or missing industry-standard keywords');
    improvementSuggestions.push('Explicitly list your core technologies, programming languages, and developer tools');
  }

  // Action verbs check
  if (foundVerbs.length >= 6) {
    score += 12;
    strengths.push('Strong usage of impact-driven action verbs (e.g., engineered, optimized, deployed)');
  } else {
    weakSections.push('Experience/Project descriptions lack strong impact-driven action verbs');
    improvementSuggestions.push(`Begin bullet points with dynamic action verbs such as ${ACTION_VERBS.slice(0, 5).join(', ')}`);
  }

  // Section checks
  const hasProjects = /project|built|developed|application|github/i.test(normalizedText);
  const hasEducation = /bachelor|b\.tech|b\.e|degree|cgpa|university|college|gpa/i.test(normalizedText);
  const hasContact = /@|phone|email|linkedin|github/i.test(normalizedText);

  if (hasProjects) {
    score += 10;
    strengths.push('Clear project portfolio and hands-on implementations highlighted');
  } else {
    weakSections.push('Projects section');
    improvementSuggestions.push('Include 2-3 substantial projects detailing problem, tech stack, and measurable impact');
  }

  if (hasEducation) {
    score += 5;
    strengths.push('Formal education and academic credentials present');
  } else {
    weakSections.push('Education details missing or hard for ATS to parse');
  }

  if (hasContact) {
    score += 5;
  } else {
    formattingIssues.push('Contact info (Email, Phone, LinkedIn) should be prominently visible at the top');
  }

  // Quantifiable metrics check (e.g. 20%, 50ms, 1000 users)
  const hasMetrics = /\d+[%kK]|\b\d+\s*(users|clients|stars|downloads|ms|seconds|reduction|improvement)/i.test(normalizedText);
  if (hasMetrics) {
    score += 5;
    strengths.push('Quantifiable metrics and measurable results included in bullet points');
  } else {
    improvementSuggestions.push('Quantify your achievements (e.g., "Increased test coverage to 85%", "Reduced latency by 30%")');
  }

  const finalScore = Math.min(98, Math.max(45, score));
  const atsCompatibility = Math.min(96, Math.max(48, finalScore - 2));

  const recommendedKeywords = ['REST APIs', 'Git', 'Agile', 'Unit Testing', 'CI/CD', 'Cloud Deployment']
    .filter((kw) => !detectedSkills.map((s) => s.toLowerCase()).includes(kw.toLowerCase()));

  return {
    score: finalScore,
    atsCompatibility,
    detectedSkills,
    missingSkills: recommendedKeywords.slice(0, 5),
    strengths,
    weakSections: weakSections.length ? weakSections : ['Experience details could be expanded'],
    formattingIssues: formattingIssues.length ? formattingIssues : ['Ensure single-column layout for ATS parser safety'],
    actionVerbsCount: foundVerbs.length,
    detectedActionVerbs: foundVerbs,
    keywords: detectedSkills.slice(0, 12),
    improvementSuggestions,
  };
};

// Main Resume Analyzer (uses Gemini or AI_API_KEY if configured, else fallback)
export const analyzeResume = async (resumeText = '', structuredData = null) => {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return analyzeResumeFallback(resumeText, structuredData);
  }

  try {
    const prompt = `
You are an expert ATS (Applicant Tracking System) and Career Coach.
Analyze the following resume content and return ONLY valid JSON with no markdown wrapping:
{
  "score": number (0-100),
  "atsCompatibility": number (0-100),
  "detectedSkills": [string],
  "missingSkills": [string],
  "strengths": [string],
  "weakSections": [string],
  "formattingIssues": [string],
  "actionVerbsCount": number,
  "detectedActionVerbs": [string],
  "keywords": [string],
  "improvementSuggestions": [string]
}

Resume Content:
${resumeText.slice(0, 4000)}
${JSON.stringify(structuredData || {}).slice(0, 1000)}
`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!response.ok) {
      console.warn(`[AI API] Status ${response.status}, falling back to heuristic engine.`);
      return analyzeResumeFallback(resumeText, structuredData);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.warn('[AI API] Error parsing response, using fallback:', error.message);
    return analyzeResumeFallback(resumeText, structuredData);
  }
};

const skillsMatch = (a = '', b = '') => {
  const s1 = a.trim().toLowerCase();
  const s2 = b.trim().toLowerCase();
  if (!s1 || !s2) return false;
  if (s1 === s2) return true;
  // Require minimum length 3 for substring containment so "c" or "r" don't match "react"
  if (s1.length >= 3 && s2.includes(s1)) return true;
  if (s2.length >= 3 && s1.includes(s2)) return true;
  return false;
};

// Calculate Match Score between Job and Candidate Profile
export const calculateJobMatch = (job, studentProfile, resumeText = '') => {
  if (!job || !studentProfile) {
    return {
      matchScore: 65,
      matchedSkills: [],
      missingSkills: [],
      reasons: ['Base match profile calculated'],
      improvementTips: ['Update your profile to see tailored recommendations'],
    };
  }

  const studentSkills = new Set([
    ...(studentProfile.skills || []).map((s) => s.toLowerCase()),
    ...(studentProfile.programmingLanguages || []).map((s) => s.toLowerCase()),
    ...(studentProfile.tools || []).map((s) => s.toLowerCase()),
  ]);

  if (resumeText) {
    SKILL_KEYWORDS_POOL.forEach((skill) => {
      if (resumeText.toLowerCase().includes(skill.toLowerCase())) {
        studentSkills.add(skill.toLowerCase());
      }
    });
  }

  const jobRequired = (job.requiredSkills || []).map((s) => s.trim().toLowerCase());
  const matchedSkills = [];
  const missingSkills = [];

  jobRequired.forEach((req) => {
    let found = false;
    for (const studentSkill of studentSkills) {
      if (skillsMatch(studentSkill, req)) {
        found = true;
        break;
      }
    }
    if (found) {
      matchedSkills.push(req);
    } else {
      missingSkills.push(req);
    }
  });

  // Calculate percentage
  let skillWeight = jobRequired.length > 0 ? (matchedSkills.length / jobRequired.length) * 60 : 50;

  // Education/CGPA weight
  let academicWeight = 20;
  if (studentProfile.cgpa && studentProfile.cgpa >= 8.0) {
    academicWeight = 25;
  } else if (studentProfile.cgpa && studentProfile.cgpa >= 7.0) {
    academicWeight = 20;
  } else {
    academicWeight = 15;
  }

  // Experience/Projects weight
  let expWeight = 15;
  if ((studentProfile.projects && studentProfile.projects.length >= 2) || (studentProfile.experience && studentProfile.experience.length >= 1)) {
    expWeight = 20;
  }

  const matchScore = Math.min(99, Math.max(30, Math.round(skillWeight + academicWeight + expWeight)));

  const reasons = [];
  if (matchedSkills.length > 0) {
    reasons.push(`Direct skill overlap on ${matchedSkills.slice(0, 4).join(', ')}`);
  }
  if (studentProfile.cgpa >= 7.5) {
    reasons.push(`Academic profile exceeds baseline criteria (CGPA: ${studentProfile.cgpa})`);
  }
  if (studentProfile.projects?.length >= 2) {
    reasons.push('Demonstrated hands-on experience through project portfolio');
  }

  const improvementTips = [];
  if (missingSkills.length > 0) {
    improvementTips.push(`Acquire or highlight proficiency in: ${missingSkills.slice(0, 3).join(', ')}`);
  }
  if (!studentProfile.resumeUrl) {
    improvementTips.push('Upload an ATS-optimized resume to increase recruiter visibility');
  }
  if (!studentProfile.github) {
    improvementTips.push('Link your GitHub profile to showcase code samples');
  }

  return {
    matchScore,
    matchedSkills: matchedSkills.map((s) => s.toUpperCase()),
    missingSkills: missingSkills.map((s) => s.toUpperCase()),
    reasons,
    improvementTips,
  };
};

// Skill Gap Analysis for Target Role
export const analyzeSkillGap = (targetRole = 'Full Stack Developer', currentSkills = []) => {
  const roleKey = Object.keys(ROLE_TAXONOMY).find(
    (k) => k.toLowerCase() === targetRole.toLowerCase()
  ) || 'Full Stack Developer';

  const requiredSkills = ROLE_TAXONOMY[roleKey] || ROLE_TAXONOMY['Full Stack Developer'];

  const normalizedCurrent = (currentSkills || []).map((s) => s.toLowerCase());

  const matched = [];
  const missing = [];

  requiredSkills.forEach((req) => {
    const isMatched = normalizedCurrent.some((cur) => skillsMatch(cur, req));
    if (isMatched) {
      matched.push(req);
    } else {
      missing.push(req);
    }
  });

  const gapPercentage = Math.round((missing.length / requiredSkills.length) * 100);
  const readinessScore = 100 - gapPercentage;

  // Roadmap generation
  const roadmap = [
    {
      phase: 'Phase 1: Foundations',
      duration: 'Weeks 1-3',
      priority: 'High',
      focus: missing.slice(0, 2),
      objective: `Master core fundamentals and syntax required for ${roleKey}`,
    },
    {
      phase: 'Phase 2: Frameworks & Ecosystem',
      duration: 'Weeks 4-7',
      priority: 'High',
      focus: missing.slice(2, 4),
      objective: 'Build modular, production-ready applications utilizing industry standards',
    },
    {
      phase: 'Phase 3: Advanced Concepts & Cloud',
      duration: 'Weeks 8-10',
      priority: 'Medium',
      focus: missing.slice(4, 6),
      objective: 'Implement testing, containerization, and automated deployment pipelines',
    },
    {
      phase: 'Phase 4: Capstone & Interview Mastery',
      duration: 'Weeks 11-12',
      priority: 'Medium',
      focus: ['System Design', 'Mock Interviews', 'Portfolio Refinement'],
      objective: 'Polish real-world projects and practice behavioral and technical rounds',
    },
  ];

  return {
    targetRole: roleKey,
    currentSkills,
    requiredSkills,
    matchedSkills: matched,
    missingSkills: missing,
    readinessScore,
    gapPercentage,
    availableRoles: Object.keys(ROLE_TAXONOMY),
    roadmap,
  };
};

// Career Assistant Chat (Context-Aware)
export const chatWithCareerAssistant = async (messages = [], studentProfile = null) => {
  const lastUserMsg = messages[messages.length - 1]?.content || '';
  const apiKey = process.env.AI_API_KEY;

  if (apiKey) {
    try {
      const studentSummary = studentProfile
        ? `Student Target Role: ${studentProfile.targetRole || 'Software'}. Current Skills: ${(studentProfile.skills || []).join(', ')}. College: ${studentProfile.college || 'Engineering'}. CGPA: ${studentProfile.cgpa || 'N/A'}.`
        : 'General Engineering Student';

      const prompt = `You are CareerBridge AI Career Assistant, a supportive, knowledgeable placement coach.
Context: ${studentSummary}
Conversation:
${messages.map((m) => `${m.role}: ${m.content}`).join('\n')}
Provide a helpful, structured, concise, and motivating response (with bullet points where appropriate):`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text;
      }
    } catch (e) {
      console.warn('[AI Assistant] API call failed, using heuristic advisor:', e.message);
    }
  }

  // Fallback intelligent career coach responses
  const q = lastUserMsg.toLowerCase();

  if (q.includes('resume') && (q.includes('improve') || q.includes('score') || q.includes('low'))) {
    return `### How to Boost Your Resume Score & ATS Compatibility:
1. **Use Impact Metrics**: Replace passive duties with quantitative outcomes (e.g., *"Optimized DB queries by 40%, reducing API response time from 200ms to 120ms"*).
2. **Action Verbs**: Lead each bullet with high-impact words: *Architected, Engineered, Implemented, Streamlined, Spearheaded*.
3. **Keyword Alignment**: Match your skills to the specific job posting keywords (e.g., *React, Node.js, REST APIs, Git, Docker*).
4. **Clean Single-Column Layout**: Multi-column formats or heavy graphics confuse ATS parsers.
5. **Project Links**: Include live deployment URLs and clean GitHub repositories with detailed READMEs.`;
  }

  if (q.includes('devops') || q.includes('cloud')) {
    return `### Recommended Path to Break into DevOps / Cloud Engineering:
- **Phase 1: Linux & Scripting**: Become fluent with command line, Bash scripting, and Git workflows.
- **Phase 2: Networking & Cloud**: Learn AWS fundamentals (EC2, S3, VPC, IAM) or Azure equivalents.
- **Phase 3: Containers**: Master **Docker** (containerization, Dockerfiles, multi-stage builds).
- **Phase 4: Orchestration**: Learn **Kubernetes** (Pods, Deployments, Services, Ingress).
- **Phase 5: CI/CD & IaC**: Build automated pipelines with **GitHub Actions** and manage infrastructure with **Terraform**.
💡 *Tip: Deploy an end-to-end full-stack app with automatic CI/CD and monitor it with Prometheus & Grafana for an impressive portfolio project!*`;
  }

  if (q.includes('roadmap') || q.includes('career')) {
    const role = studentProfile?.targetRole || 'Software Development';
    return `### Career Acceleration Roadmap for **${role}**:
1. **Foundation (Weeks 1-4)**: Master Data Structures, Algorithms, and Core Computer Science fundamentals (OOP, DBMS, OS, Networking).
2. **Specialized Tech Stack (Weeks 5-8)**: Build 2 production-grade applications that solve real-world problems.
3. **System Design & Clean Code (Weeks 9-10)**: Learn API architecture, database indexing, caching strategies (Redis), and testing.
4. **Placement Prep (Weeks 11-12)**: Daily LeetCode practice, mock behavioral interviews using the STAR method, and tailored resume optimization on CareerBridge AI.`;
  }

  if (q.includes('internship') || q.includes('job') || q.includes('match')) {
    const currentSkills = studentProfile?.skills?.join(', ') || 'modern web technologies';
    return `Based on your profile skills in **${currentSkills}**:
- Check out the **Jobs & Internships** tab where our AI Matching engine has ranked openings according to your match percentage.
- Filter for **Internship** or **Full-time** roles and look for positions with >75% compatibility.
- Ensure your resume is uploaded so recruiters can directly review and shortlist your profile!`;
  }

  return `Hello! I'm your CareerBridge AI Assistant. I can help you with:
- Analyzing and improving your **ATS Resume Score**
- Creating a personalized **Skill Gap & Learning Roadmap**
- Recommending tailored **Internships and Job Openings**
- Preparing for technical and behavioral **Interviews**

What specific goal or question would you like guidance on today?`;
};
