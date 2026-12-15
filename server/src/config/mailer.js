import nodemailer from 'nodemailer';

let transporter = null;

export const initTransporter = async () => {
  if (transporter) return transporter;

  const hasConfig = process.env.EMAIL_USER && process.env.EMAIL_PASSWORD;

  if (hasConfig) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: Number(process.env.EMAIL_PORT) === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
    console.log('[Mailer] Configured with provided SMTP credentials.');
  } else {
    // Development fallback using Ethereal or mock logger
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
      console.log(`[Mailer] Fallback Ethereal test account active: ${testAccount.user}`);
    } catch (err) {
      console.warn('[Mailer] Could not create Ethereal account, falling back to simulated mailer:', err.message);
      transporter = {
        sendMail: async (options) => {
          console.log('[Mailer Fallback - Simulated Email]:', {
            to: options.to,
            subject: options.subject,
            preview: options.text || options.html?.slice(0, 150)
          });
          return { messageId: 'simulated-' + Date.now() };
        }
      };
    }
  }

  return transporter;
};

export const getTransporter = () => transporter;
