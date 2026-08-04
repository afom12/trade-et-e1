import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { sendEmail } from "@/lib/sendEmail";
import { sendUserEmailSchema } from "@/lib/validation/admin-user";

type RouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { userId } = await context.params;
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const parsed = sendUserEmailSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid payload.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const from = process.env.SMTP_FROM ?? process.env.GMAIL ?? "no-reply@tradeethiopia.com";

    const formattedHtml = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #0f5a95; margin-top: 0;">Trade Ethiopia Notice</h2>
        <p>Dear <strong>${user.name}</strong>,</p>
        <div style="background-color: #f8fafc; padding: 16px; border-left: 4px solid #0f5a95; margin: 20px 0; border-radius: 4px;">
          ${parsed.data.message.replace(/\n/g, "<br/>")}
        </div>
        <p style="font-size: 13px; color: #64748b; margin-top: 30px;">
          This email was sent to you by an administrator at Trade Ethiopia. If you have questions, please contact support.
        </p>
      </div>
    `;

    await sendEmail({
      to: user.email,
      from,
      subject: parsed.data.subject,
      message: formattedHtml,
    });

    return NextResponse.json({ success: true, message: `Email sent to ${user.email}.` }, { status: 200 });
  } catch (error: unknown) {
    console.error("Send user email failed:", error);
    return NextResponse.json({ error: "Failed to send email. Please check server SMTP configuration." }, { status: 500 });
  }
}
