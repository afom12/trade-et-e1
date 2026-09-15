import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import prisma from "@/lib/prisma";
import { sendEmail } from "@/lib/sendEmail";

const adminUserIds = (process.env.BETTER_AUTH_ADMIN_USER_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql", // or "mysql", "postgresql", ...etc
  }),
  trustedOrigins: [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://[::1]:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    "http://[::1]:3001",
    "https://tradethiopia.com",
    "https://www.tradethiopia.com",
  ],
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
      adminUserIds,
    }),
  ],
  emailAndPassword: {
    enabled: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
    sendResetPassword: async ({ user, url }) => {
      const from = process.env.SMTP_FROM ?? process.env.GMAIL ?? "no-reply@tradeethiopia.local";
      await sendEmail({
        to: user.email,
        from,
        subject: "Reset your Trade Ethiopia password",
        message: `
          <div style="font-family:Arial,sans-serif;line-height:1.5;color:#0f172a;">
            <h2>Reset your password</h2>
            <p>Click the button below to set a new password for your Trade Ethiopia account.</p>
            <p>
              <a href="${url}" style="display:inline-block;background:#0f5a95;color:#ffffff;padding:10px 16px;border-radius:6px;text-decoration:none;">
                Reset Password
              </a>
            </p>
            <p>If you did not request this, you can ignore this email.</p>
          </div>
        `,
      });
    },
  },
  socialProviders: {
    google: {
      enabled: Boolean(googleClientId && googleClientSecret),
      clientId: googleClientId as string,
      clientSecret: googleClientSecret as string,
    },
  },
});
