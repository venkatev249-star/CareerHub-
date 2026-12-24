import nodemailer from "nodemailer";

export async function sendPasswordResetEmail(to: string, name: string, resetUrl: string): Promise<boolean> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;

  if (!host || !user || !pass) {
    console.log(`[CareerHub Dev Email] Password reset link for ${to}: ${resetUrl}`);
    return false;
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || "CareerHub <noreply@careerhub.local>",
    to,
    subject: "Reset your CareerHub password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0B1F3A;">
        <h2 style="margin-bottom: 8px;">Reset your password</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your CareerHub account password. Click the button below to choose a new password. This link expires in 1 hour.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background: #1D4ED8; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">Reset Password</a>
        </p>
        <p style="font-size: 13px; color: #64748B;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
  return true;
}
