import { isEmailConfigured, sendEmail } from "@/lib/sendEmail";

/**
 * Single choke point for every transactional email in the app.
 *
 * Today this delivers through the existing Gmail/nodemailer transport. To move
 * to a dedicated provider (Resend, SendGrid, SES) later, replace the body of
 * `deliver()` — nothing else in the codebase needs to change.
 */

export interface OutboundEmail {
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  /** Short label used in logs to identify which notification failed. */
  kind: string;
  attachments?: Parameters<typeof sendEmail>[0]["attachments"];
}

function isConfigured() {
  return isEmailConfigured();
}

async function deliver({ to, replyTo, subject, html, attachments }: OutboundEmail) {
  const from =
    process.env.SMTP_FROM ??
    process.env.SMTP_USER ??
    process.env.GMAIL ??
    "no-reply@tradethiopia.com";
  await sendEmail({
    to,
    from,
    replyTo,
    subject: subject.replace(/[\r\n]+/g, " ").trim(),
    message: html,
    attachments,
  });
}

/**
 * Sends without blocking the caller's response.
 *
 * Notification email must never delay or fail the user's actual request — a
 * buyer's RFQ is saved whether or not the courtesy email goes out. Failures are
 * logged loudly (not swallowed) so delivery problems are visible in logs rather
 * than silently losing leads.
 */
export function sendTransactionalEmail(email: OutboundEmail): void {
  if (!email.to) return;

  if (!isConfigured()) {
    console.warn(
      `[email:${email.kind}] skipped — no SMTP credentials configured (set SMTP_HOST/SMTP_USER/SMTP_PASSWORD).`
    );
    return;
  }

  void deliver(email)
    .then(() => {
      console.info(`[email:${email.kind}] sent`);
    })
    .catch((err) => {
      console.error(`[email:${email.kind}] FAILED:`, err);
    });
}

/** Awaitable variant, for callers that genuinely need delivery confirmed. */
export async function sendTransactionalEmailAndWait(email: OutboundEmail): Promise<boolean> {
  if (!email.to || !isConfigured()) return false;
  try {
    await deliver(email);
    return true;
  } catch (err) {
    console.error(`[email:${email.kind}] FAILED:`, err);
    return false;
  }
}
