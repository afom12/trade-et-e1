/**
 * Verifies your SMTP configuration and optionally sends a test email.
 *
 *   npx tsx scripts/test-email.ts                  # verify connection only
 *   npx tsx scripts/test-email.ts you@example.com  # verify, then send a test
 *
 * Reads credentials from .env — nothing is hardcoded here.
 */
import "dotenv/config";
import { isEmailConfigured, sendEmail, verifyEmailConnection } from "../lib/sendEmail";

async function main() {
  const recipient = process.argv[2];

  console.log("Checking email configuration…\n");

  const usingSmtp = Boolean(process.env.SMTP_HOST);
  console.log(`  Mode:     ${usingSmtp ? "generic SMTP" : "legacy Gmail service"}`);
  if (usingSmtp) {
    console.log(`  Host:     ${process.env.SMTP_HOST}`);
    console.log(`  Port:     ${process.env.SMTP_PORT ?? "587 (default)"}`);
    console.log(`  User:     ${process.env.SMTP_USER ?? "(not set)"}`);
    console.log(`  Password: ${process.env.SMTP_PASSWORD ? "set" : "(NOT SET)"}`);
  } else {
    console.log(`  User:     ${process.env.GMAIL ?? "(not set)"}`);
    console.log(`  Password: ${process.env.GENPASSWORD ? "set" : "(NOT SET)"}`);
  }
  console.log(`  From:     ${process.env.SMTP_FROM ?? process.env.SMTP_USER ?? process.env.GMAIL ?? "(not set)"}\n`);

  if (!isEmailConfigured()) {
    console.error("✗ Not configured. Set SMTP_HOST + SMTP_USER + SMTP_PASSWORD in .env");
    process.exit(1);
  }

  try {
    await verifyEmailConnection();
    console.log("✓ Connected to the mail server and authenticated successfully.\n");
  } catch (err) {
    console.error("✗ Could not connect or authenticate:\n");
    console.error(err instanceof Error ? err.message : err);
    console.error("\nCommon causes: wrong port (try 465 or 587), wrong host, or the");
    console.error("mailbox requires an app-specific password rather than the login password.");
    process.exit(1);
  }

  if (!recipient) {
    console.log("No recipient given — skipping test send.");
    console.log("To send one:  npx tsx scripts/test-email.ts you@example.com");
    return;
  }

  const from = process.env.SMTP_FROM ?? process.env.SMTP_USER ?? process.env.GMAIL!;
  try {
    await sendEmail({
      to: recipient,
      from,
      subject: "TradeEthiopia — email configuration test",
      message: `
        <div style="font-family:Arial,sans-serif;padding:16px;">
          <h2 style="color:#0c244b;">Email is working</h2>
          <p>If you are reading this, TradeEthiopia can send transactional email successfully.</p>
          <p style="color:#64748b;font-size:12px;">Sent ${new Date().toISOString()}</p>
        </div>`,
    });
    console.log(`✓ Test email sent to ${recipient}`);
    console.log("  Check the inbox AND the spam folder — where it lands tells you");
    console.log("  whether your domain's SPF/DKIM records are set up correctly.");
  } catch (err) {
    console.error(`✗ Send failed:`, err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

main();
