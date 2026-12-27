import "server-only";
import nodemailer from "nodemailer";

export const mailReady = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
export type Mail = { to: string; subject: string; text: string; html?: string; attachments?: { filename: string; content: Buffer }[] };

/** True when the email really left. On a developer's computer without SMTP it is printed instead. */
export async function sendMail(mail: Mail) {
  if (!mailReady()) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP is not configured");
    console.info(`[email ke ${mail.to}] ${mail.subject}\n${mail.text}`);
    return false;
  }
  const port = Number(process.env.SMTP_PORT || 587);
  await nodemailer
    .createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
      connectionTimeout: 10000,
    })
    .sendMail({ from: process.env.SMTP_FROM, ...mail });
  return true;
}
