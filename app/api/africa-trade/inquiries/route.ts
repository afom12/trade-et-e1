import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyMember } from "@/lib/company-membership";
import { submitLead } from "@/lib/leads/submit-lead";
import {
  AFRICA_INQUIRY_MAX_BODY_BYTES,
  africaInquirySchema,
  formatRequestedQuantity,
} from "@/features/africa-trade/policy/inquiry";
import { getListingOwner } from "@/features/africa-trade/server/listings";

/**
 * POST /api/africa-trade/inquiries — a buyer inquiry about one Africa Trade
 * listing.
 *
 * The listing must be publicly visible (approved, not demo, supplier not
 * locked). The supplier is read from the listing on the server; the inquiry
 * is stored through the shared lead service, so it appears in the supplier's
 * leads inbox (or with the trade desk when the listing has no supplier
 * account), in the buyer's /messages thread, and in both parties' email and
 * in-app notifications. The response states exactly where it was delivered;
 * the client must not claim anything else.
 */
export async function POST(request: Request) {
  try {
    const authResult = await requireAuthApi();
    if ("error" in authResult) {
      return NextResponse.json(
        { error: "Please sign in to send an inquiry.", code: "AUTH_REQUIRED" },
        { status: 401 },
      );
    }
    const { session } = authResult;

    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (declaredLength > AFRICA_INQUIRY_MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Inquiry is too large." }, { status: 413 });
    }
    const raw = await request.text();
    if (raw.length > AFRICA_INQUIRY_MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Inquiry is too large." }, { status: 413 });
    }

    let json: unknown = null;
    try {
      json = JSON.parse(raw);
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const parsed = africaInquirySchema.safeParse(json);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json(
        { error: issue?.message || "Invalid inquiry.", field: issue?.path.join(".") || null },
        { status: 400 },
      );
    }
    const input = parsed.data;

    const owner = await getListingOwner(input.listingId, input.listingSource);
    if (!owner) {
      return NextResponse.json(
        { error: "This listing is no longer available.", code: "LISTING_UNAVAILABLE" },
        { status: 404 },
      );
    }

    // Suppliers cannot send inquiries to their own listing.
    if (owner.company && (await requireCompanyMember(session.user.id, owner.company.id))) {
      return NextResponse.json(
        { error: "This is your own company's listing.", code: "OWN_LISTING" },
        { status: 400 },
      );
    }

    const result = await submitLead(
      request,
      session,
      {
        name: session.user.name,
        // Identity comes from the session inside submitLead; never from the form.
        email: session.user.email,
        phone: input.phone,
        itemRequested: owner.title.slice(0, 300),
        requestedAmount: formatRequestedQuantity(input.quantity, input.unit),
        notes: input.message,
        track: "international_b2b",
        source: "PRODUCT_INQUIRY",
        marketplace: "AFRICA_TRADE",
        quantityUnit: input.unit,
        incoterm: input.incoterm,
        destinationCountry: input.destinationCountry,
        requesterCompanyId: input.requesterCompanyId,
        ...(input.listingSource === "catalog"
          ? { africaProductId: owner.listingId }
          : { b2bProductId: owner.listingId }),
      },
      { resolvedTargetCompanyId: owner.company?.id ?? null },
    );

    if (!result.ok) {
      return NextResponse.json(result.body, { status: result.status, headers: result.headers });
    }

    return NextResponse.json(
      {
        success: true,
        leadId: result.lead.id,
        reusedConversation: result.reusedConversation,
        delivery: result.delivery,
        conversationUrl: `/messages?leadId=${encodeURIComponent(result.lead.id)}`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Africa Trade inquiry failed:", error);
    return NextResponse.json(
      {
        // The failure may come after the lead was stored, so do not claim
        // either outcome; point the buyer to where a stored inquiry appears.
        error: "We couldn't confirm that your inquiry was sent. Check My Messages before trying again.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}
