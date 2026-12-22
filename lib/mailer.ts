import nodemailer from "nodemailer";

export function smtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.SMTP_FROM,
  );
}

export async function sendPasswordResetEmail(options: {
  to: string;
  fullName: string;
  resetUrl: string;
}) {
  if (!smtpConfigured()) return false;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: options.to,
    subject: "Reset your Edlegna password",
    text: `Hello ${options.fullName},\n\nReset your Edlegna password using this link:\n${options.resetUrl}\n\nThis link expires in 30 minutes. If you did not request it, ignore this email.`,
    html: `
      <p>Hello ${options.fullName},</p>
      <p>Reset your Edlegna password using the link below:</p>
      <p><a href="${options.resetUrl}">Reset password</a></p>
      <p>This link expires in 30 minutes. If you did not request it, ignore this email.</p>
    `,
  });
  return true;
}
