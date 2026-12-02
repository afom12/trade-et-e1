import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/require-auth";
import { leadCaptureSchema } from "@/lib/validation/lead";
import { submitLead } from "@/lib/leads/submit-lead";

/**
 * Generic lead / RFQ capture. Routing, duplicate protection, metering and
 * notifications live in lib/leads/submit-lead.ts, shared with the Africa
 * Trade inquiry endpoint (app/api/africa-trade/inquiries/route.ts).
 */
export async function POST(request: Request) {
  try {
    const authResult = await requireAuthApi();
    if ("error" in authResult) {
      return NextResponse.json(
        { error: "Please sign up or sign in before sending an inquiry.", code: "AUTH_REQUIRED" },
        { status: 401 }
      );
    }
    const { session } = authResult;

    const body = await request.json().catch(() => null);
    const parsed = leadCaptureSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid payload";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const result = await submitLead(request, session, parsed.data);
    if (!result.ok) {
      return NextResponse.json(result.body, { status: result.status, headers: result.headers });
    }

    return NextResponse.json(
      {
        success: true,
        message: "Thank you! Your request has been received. Our team will contact you shortly.",
        lead: result.lead,
        reusedConversation: result.reusedConversation,
        delivery: result.delivery,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Lead submission error:", error);
    return NextResponse.json(
      { error: "Failed to process your request. Please try again or contact support." },
      { status: 500 }
    );
  }
}
