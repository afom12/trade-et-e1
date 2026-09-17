import nodemailer from "nodemailer";

type SendMailInput = {
  to: string;
  from: string;
  replyTo?: string;
  subject: string;
  message: string;
  attachments?: nodemailer.SendMailOptions["attachments"];
};

/**
 * Builds the SMTP transport from environment variables.
 *
 * Preferred: generic SMTP config (SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASSWORD),
 * which works with a business mailbox, Google Workspace, Microsoft 365, or any
 * transactional provider's SMTP endpoint.
 *
 * Falls back to the legacy Gmail credentials (GMAIL/GENPASSWORD) so existing
 * setups keep working untouched.
 */
function createTransport() {
  const host = process.env.SMTP_HOST;

  if (host) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    return nodemailer.createTransport({
      host,
      port,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      // 465 is implicit TLS; 587 upgrades via STARTTLS.
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }

  return nodemailer.createTransport({
    service: "gmail",
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    auth: {
      user: process.env.GMAIL,
      pass: process.env.GENPASSWORD,
    },
  });
}

/** True when enough configuration exists to attempt a send. */
export function isEmailConfigured() {
  return Boolean(
    (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) ||
      (process.env.GMAIL && process.env.GENPASSWORD)
  );
}

export async function sendEmail({ to, from, replyTo, subject, message, attachments }: SendMailInput) {
  const transporter = createTransport();

  await transporter.sendMail({
    to,
    from,
    replyTo,
    subject,
    text: message,
    html: message,
    attachments,
  });
}

/**
 * Verifies the SMTP connection and credentials without sending anything.
 * Useful for checking a new mailbox configuration is correct.
 */
export async function verifyEmailConnection() {
  const transporter = createTransport();
  await transporter.verify();
}
