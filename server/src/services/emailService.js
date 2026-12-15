import { initTransporter } from '../config/mailer.js';

const emailWrapper = (title, content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 20px; }
    .card { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .header { background: #026fc7; color: white; padding: 28px 24px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0 0; opacity: 0.9; font-size: 14px; }
    .body { padding: 32px 24px; font-size: 15px; line-height: 1.6; }
    .btn { display: inline-block; background-color: #026fc7; color: #ffffff !important; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
    .footer { background: #f1f5f9; padding: 20px 24px; text-align: center; font-size: 12px; color: #64748b; }
    .info-box { background: #f8fafc; border-left: 4px solid #026fc7; padding: 12px 16px; border-radius: 4px; margin: 16px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>CareerBridge AI</h1>
      <p>Placement & Internship Excellence</p>
    </div>
    <div class="body">
      <h2>${title}</h2>
      ${content}
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} CareerBridge AI. All rights reserved.</p>
      <p>This is an automated system notification.</p>
    </div>
  </div>
</body>
</html>
`;

export const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = await initTransporter();
    const info = await transporter.sendMail({
      from: `"CareerBridge AI" <${process.env.EMAIL_USER || 'no-reply@careerbridge.ai'}>`,
      to,
      subject,
      text: text || subject,
      html,
    });
    console.log(`[Email Sent] to: ${to} | subject: "${subject}" | id: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`[Email Failed] to: ${to} | error: ${error.message}`);
    // Don't crash the server on email failure
    return null;
  }
};

export const sendWelcomeEmail = async (user) => {
  const content = `
    <p>Hi <strong>${user.name}</strong>,</p>
    <p>Welcome to <strong>CareerBridge AI</strong>! Your account has been successfully created as a <strong>${user.role.toUpperCase()}</strong>.</p>
    <p>Complete your profile, explore opportunities, and let our AI matching engine accelerate your career journey.</p>
    <a class="btn" href="${process.env.CLIENT_URL || 'http://localhost:5173'}/login">Log In to Dashboard</a>
  `;
  return sendEmail({
    to: user.email,
    subject: 'Welcome to CareerBridge AI 🎉',
    html: emailWrapper('Welcome Aboard!', content),
  });
};

export const sendPasswordResetEmail = async (user, resetToken) => {
  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
  const content = `
    <p>Hi <strong>${user.name}</strong>,</p>
    <p>You requested a password reset for your CareerBridge AI account. Click the button below to set a new password. This link is valid for 1 hour.</p>
    <a class="btn" href="${resetUrl}">Reset Password</a>
    <p>If you did not request this, please ignore this email.</p>
    <div class="info-box">Reset Link: <a href="${resetUrl}">${resetUrl}</a></div>
  `;
  return sendEmail({
    to: user.email,
    subject: 'Reset your CareerBridge AI password',
    html: emailWrapper('Password Reset Request', content),
  });
};

export const sendApplicationStatusEmail = async (application, student, job, note) => {
  const content = `
    <p>Hi <strong>${student.name}</strong>,</p>
    <p>Your application for <strong>${job.title}</strong> at <strong>${job.company?.name || 'the company'}</strong> has updated status:</p>
    <div class="info-box">
      <strong>New Status:</strong> <span style="color: #026fc7; font-weight: bold;">${application.status}</span><br>
      ${note ? `<strong>Recruiter Note:</strong> ${note}` : ''}
    </div>
    <a class="btn" href="${process.env.CLIENT_URL || 'http://localhost:5173'}/student/applications">View Application Timeline</a>
  `;
  return sendEmail({
    to: student.email,
    subject: `Application Update: ${job.title} (${application.status})`,
    html: emailWrapper('Application Status Update', content),
  });
};

export const sendInterviewScheduledEmail = async (interview, candidate, job, recruiter) => {
  const dateFormatted = new Date(interview.scheduledDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const content = `
    <p>Hi <strong>${candidate.name}</strong>,</p>
    <p>Congratulations! An interview has been scheduled for your application for <strong>${job.title}</strong> at <strong>${job.company?.name || 'the company'}</strong>.</p>
    <div class="info-box">
      <strong>Interview Type:</strong> ${interview.interviewType}<br>
      <strong>Date:</strong> ${dateFormatted}<br>
      <strong>Time:</strong> ${interview.scheduledTime}<br>
      <strong>Interviewer:</strong> ${interview.interviewer}<br>
      ${interview.meetingLink ? `<strong>Link:</strong> <a href="${interview.meetingLink}">${interview.meetingLink}</a><br>` : ''}
      ${interview.locationDetails ? `<strong>Location:</strong> ${interview.locationDetails}<br>` : ''}
      ${interview.notes ? `<strong>Notes:</strong> ${interview.notes}` : ''}
    </div>
    <a class="btn" href="${process.env.CLIENT_URL || 'http://localhost:5173'}/student/interviews">View Interview Details</a>
  `;
  return sendEmail({
    to: candidate.email,
    subject: `Interview Scheduled: ${job.title}`,
    html: emailWrapper('Interview Invitation', content),
  });
};
