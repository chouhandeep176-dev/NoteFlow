import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

async function sendEmail({ to, subject, html, text }) {
  const mailer = getTransporter();
  if (!mailer) {
    console.log('\n[Email Dev Fallback]');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${text}\n`);
    return { delivered: false, devLogged: true };
  }

  await mailer.sendMail({
    from: env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  });
  return { delivered: true };
}

export async function sendVerificationEmail({ to, name, token }) {
  const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to,
    subject: 'Verify your NoteFlow email address',
    text: `Hi ${name},\n\nVerify your NoteFlow account by visiting:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#414A50">
        <h2>Verify your NoteFlow email</h2>
        <p>Hi ${name},</p>
        <p>Thanks for joining NoteFlow. Click the button below to verify your email address:</p>
        <p style="margin:24px 0">
          <a href="${verifyUrl}" style="background:#414A50;color:#CAEDDE;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">
            Verify Email
          </a>
        </p>
        <p style="font-size:12px;color:#85A6B1">This link expires in 24 hours.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail({ to, name, token }) {
  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to,
    subject: 'Reset your NoteFlow password',
    text: `Hi ${name},\n\nReset your NoteFlow password using this link:\n${resetUrl}\n\nThis link expires in 15 minutes. If you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#414A50">
        <h2>Reset your NoteFlow password</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your password. Click below to choose a new password:</p>
        <p style="margin:24px 0">
          <a href="${resetUrl}" style="background:#414A50;color:#CAEDDE;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">
            Reset Password
          </a>
        </p>
        <p style="font-size:12px;color:#85A6B1">This link expires in 15 minutes. If you didn't request this, ignore this email.</p>
      </div>
    `,
  });
}
