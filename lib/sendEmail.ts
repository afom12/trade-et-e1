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

/**
 * Development safety for databases that hold copies of real customer data.
 * Neither variable is set in production, so delivery there is unchanged.
 * - EMAIL_DELIVERY=disabled: log instead of sending.
 * - EMAIL_REDIRECT_TO=<address>: send every email to that inbox instead, with
 *   the intended recipient in the subject.
 */
export function emailDeliveryTarget(to: string, subject: string) {
  if (process.env.EMAIL_DELIVERY?.trim().toLowerCase() === "disabled") return null;
  const redirect = process.env.EMAIL_REDIRECT_TO?.trim();
  if (redirect) return { to: redirect, subject: `[TEST, for ${to}] ${subject}` };
  return { to, subject };
}

export async function sendEmail({ to, from, replyTo, subject, message, attachments }: SendMailInput) {
  const target = emailDeliveryTarget(to, subject);
  if (!target) {
    console.info(`[email] delivery disabled (EMAIL_DELIVERY=disabled); not sent to *@${to.split("@")[1] ?? "?"}: ${subject}`);
    return;
  }
  const transporter = createTransport();

  await transporter.sendMail({
    to: target.to,
    from,
    replyTo,
    subject: target.subject,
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
