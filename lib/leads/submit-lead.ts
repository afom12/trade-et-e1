import prisma from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email/send";
import { createAdminNotifications, notifyCompanyMembers } from "@/features/notifications/server/notify";
import {
  buyerLeadConfirmationEmail,
  escapeEmailHtml,
  safeEmailSubject,
  sellerNewLeadEmail,
} from "@/lib/email/templates";
import type { LeadCaptureInput } from "@/lib/validation/lead";
import { resolveTargetCompanyId } from "@/lib/lead-routing";
import { requireCompanyMember } from "@/lib/company-membership";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { lockedCompanyError } from "@/lib/company-lock-actions";

/**
 * Shared lead (inquiry / RFQ) submission used by `POST /api/leads` and the
 * Africa Trade inquiry endpoint. Extracted from app/api/leads/route.ts so both
 * entry points share one implementation of routing, metering, notification and
 * duplicate protection; behaviour for existing callers is unchanged apart from
 * the security fixes noted inline.
 */

export interface SubmitLeadSession {
  user: { id: string; name: string; email: string };
}

export type LeadDelivery =
  /** Stored against a supplier company: visible in its leads inbox, emailed + notified. */
  | { channel: "SUPPLIER_INBOX"; supplierName: string | null }
  /** No supplier company: handled by the TradeEthiopia trade desk. */
  | { channel: "TRADE_DESK" };

export type SubmitLeadResult =
  | {
      ok: true;
      status: 201;
      lead: {
        id: string;
        name: string;
        phone: string;
        email: string | null;
        itemRequested: string;
        requestedAmount: string;
        status: string;
        source: string;
        createdAt: Date;
      };
      reusedConversation: boolean;
      delivery: LeadDelivery;
    }
  | { ok: false; status: 403 | 404 | 429; body: Record<string, unknown>; headers?: Record<string, string> };

export interface SubmitLeadOptions {
  /**
   * Supplier company resolved by the caller from a listing it has already
   * checked (Africa Trade). When provided it wins over every other source.
   * `null` means "the listing has no supplier — route to the trade desk".
   */
  resolvedTargetCompanyId?: string | null;
}

export async function submitLead(
  request: Request,
  session: SubmitLeadSession,
  input: LeadCaptureInput,
  options: SubmitLeadOptions = {},
): Promise<SubmitLeadResult> {
  const rateLimit = await consumeApiRateLimit({
    namespace: "lead-create",
    identity: getRequestIdentity(request, session.user.id),
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return {
      ok: false,
      status: 429,
      body: { error: "Too many requests were submitted. Please wait before trying again." },
      headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
    };
  }

  // The buyer may say they are acting for a company, but only a company they
  // actually belong to. Previously this id was stored exactly as sent, so any
  // signed-in user could make an inquiry appear to come from any company
  // (audit H1). It now requires an ACTIVE membership.
  if (input.requesterCompanyId) {
    const membership = await requireCompanyMember(session.user.id, input.requesterCompanyId);
    if (!membership) {
      return {
        ok: false,
        status: 403,
        body: { error: "You can only send inquiries on behalf of a company you belong to.", code: "NOT_COMPANY_MEMBER" },
      };
    }
  }

  // Route from the listing rather than trusting the form to send the right
  // company. Several buyer entry points never sent `targetCompanyId`, which
  // produced leads no supplier could ever see. The listing's owner is the
  // authoritative answer, so it wins over whatever the client supplied.
  let targetCompanyId: string | null;
  if (options.resolvedTargetCompanyId !== undefined) {
    targetCompanyId = options.resolvedTargetCompanyId;
  } else {
    const derivedTargetCompanyId = await resolveTargetCompanyId({
      b2bProductId: input.b2bProductId,
      localProductId: input.localProductId,
      africaProductId: input.africaProductId,
    });
    targetCompanyId = derivedTargetCompanyId ?? input.targetCompanyId ?? null;
  }

  // A client-supplied target must at least be a real company; an unknown id
  // would otherwise create a lead nobody can ever see.
  if (targetCompanyId && options.resolvedTargetCompanyId === undefined && !input.b2bProductId && !input.localProductId && !input.africaProductId) {
    const exists = await prisma.company.findUnique({ where: { id: targetCompanyId }, select: { id: true } });
    if (!exists) {
      return { ok: false, status: 404, body: { error: "That supplier could not be found.", code: "TARGET_NOT_FOUND" } };
    }
  }

  // No new inquiries reach a seller locked by an admin.
  const locked = await lockedCompanyError(targetCompanyId, "buyer");
  if (locked) return { ok: false, status: 403, body: locked };

  // Duplicate protection: an open inquiry from this buyer about the same
  // listing is reused (its thread is reopened) instead of creating a second
  // lead and a second supplier notification.
  const reusableLead = input.source === "PRODUCT_INQUIRY"
    ? await prisma.lead.findFirst({
        where: {
          userId: session.user.id,
          targetCompanyId,
          b2bProductId: input.b2bProductId ?? null,
          localProductId: input.localProductId ?? null,
          africaProductId: input.africaProductId ?? null,
          // Without a listing, only an identical request counts as a duplicate.
          ...(input.b2bProductId || input.localProductId || input.africaProductId
            ? {}
            : { itemRequested: input.itemRequested }),
          status: { in: ["NEW", "CONTACTED", "IN_PROGRESS"] },
        },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      })
    : null;

  const leadSelect = {
    id: true, name: true, phone: true, email: true, itemRequested: true,
    requestedAmount: true, status: true, source: true, createdAt: true,
  } as const;

  const lead = reusableLead
    ? await prisma.lead.update({
        where: { id: reusableLead.id },
        data: {
          requestedAmount: input.requestedAmount,
          budget: input.budget,
          notes: input.notes,
          ...(input.quantityUnit !== undefined && { quantityUnit: input.quantityUnit }),
          ...(input.incoterm !== undefined && { incoterm: input.incoterm }),
          ...(input.destinationCountry !== undefined && { destinationCountry: input.destinationCountry }),
        },
        select: leadSelect,
      })
    : await prisma.lead.create({
        data: {
          // Account identity is authoritative. Form values cannot impersonate
          // another buyer after authentication.
          name: session.user.name,
          phone: input.phone,
          email: session.user.email,
          itemRequested: input.itemRequested,
          requestedAmount: input.requestedAmount,
          budget: input.budget,
          track: input.track,
          notes: input.notes,
          source: input.source,
          userId: session.user.id,
          requesterCompanyId: input.requesterCompanyId,
          targetCompanyId,
          b2bProductId: input.b2bProductId,
          localProductId: input.localProductId,
          africaProductId: input.africaProductId,
          marketplace: input.marketplace,
          quantityUnit: input.quantityUnit,
          incoterm: input.incoterm,
          destinationCountry: input.destinationCountry,
        },
        select: leadSelect,
      });

  if (reusableLead) {
    await prisma.conversationParticipantState.updateMany({
      where: { leadId: lead.id, hiddenAt: { not: null } },
      data: { hiddenAt: null },
    });
  }

  // Meter the seller's package lead allowance (ServicePackage.maxRequests
  // for SELLER packages — see schema comment). Best-effort and non-blocking:
  // the lead already exists and must still reach the inbox, so a metering
  // failure must never fail the submission. Guarded by requestsRemaining > 0
  // so it floors at 0; the actual inbox cutoff is the leadAccess gate in
  // app/api/company/leads/route.ts, not this counter reaching zero.
  if (targetCompanyId && !reusableLead) {
    const productTrack = input.b2bProductId || input.africaProductId
      ? "INTERNATIONAL_B2B"
      : input.localProductId
        ? "LOCAL_B2B"
        : null;

    if (productTrack) {
      prisma.userSubscription
        .updateMany({
          where: {
            companyId: targetCompanyId,
            status: "ACTIVE",
            endDate: { gte: new Date() },
            requestsRemaining: { gt: 0 },
            package: { track: productTrack, audience: "SELLER" },
          },
          data: { requestsRemaining: { decrement: 1 } },
        })
        .catch((error) => console.error("Failed to meter seller lead allowance:", error));
    }
  }

  const marketplaceLabel = input.marketplace === "AFRICA_TRADE" ? "Africa Trade" : "TradeEthiopia";
  const tradeTerms = [
    input.quantityUnit ? `Unit: ${input.quantityUnit}` : null,
    input.incoterm ? `Incoterm: ${input.incoterm}` : null,
    input.destinationCountry ? `Destination: ${input.destinationCountry}` : null,
  ].filter(Boolean).join(" · ");

  // Notify the TradeEthiopia sourcing desk (unchanged behaviour, non-blocking).
  sendTransactionalEmail({
    kind: "lead.admin-desk",
    to: process.env.GMAIL || "sales@tradethiopia.com",
    subject: safeEmailSubject(
      `[${marketplaceLabel} Lead / RFQ] ${input.itemRequested} from ${session.user.name}`
    ),
    html: `
      <h2>New Sourcing Lead / RFQ Submitted</h2>
      <p><strong>Marketplace:</strong> ${escapeEmailHtml(marketplaceLabel)}</p>
      <p><strong>Routed to:</strong> ${targetCompanyId ? "Supplier inbox" : "Trade desk (no supplier account)"}</p>
      <p><strong>Customer Name:</strong> ${escapeEmailHtml(session.user.name)}</p>
      <p><strong>Mandatory Phone Number:</strong> ${escapeEmailHtml(input.phone)}</p>
      <p><strong>Email Address:</strong> ${escapeEmailHtml(session.user.email)}</p>
      <p><strong>Item / Service Requested:</strong> ${escapeEmailHtml(input.itemRequested)}</p>
      <p><strong>Desired Quantity / Amount:</strong> ${escapeEmailHtml(input.requestedAmount)}</p>
      ${tradeTerms ? `<p><strong>Trade terms:</strong> ${escapeEmailHtml(tradeTerms)}</p>` : ""}
      <p><strong>Budget / Destination:</strong> ${escapeEmailHtml(input.budget || "N/A")}</p>
      <p><strong>Additional Notes:</strong> ${escapeEmailHtml(input.notes || "None")}</p>
      <p><strong>Lead Source:</strong> ${escapeEmailHtml(input.source)}</p>
      <p><strong>Submitted At:</strong> ${lead.createdAt.toISOString()}</p>
    `,
  });

  // Notify the supplier this inquiry was aimed at, so they don't have to be
  // logged in to discover they have business waiting.
  let targetCompanyName: string | null = null;
  if (targetCompanyId) {
    const targetCompany = await prisma.company.findUnique({
      where: { id: targetCompanyId },
      select: { displayName: true, email: true },
    });

    if (targetCompany) {
      targetCompanyName = targetCompany.displayName;
      const dashboardPath = "/mydashboard/seller/leads-inbox";

      if (targetCompany.email) {
        const { subject, html } = sellerNewLeadEmail({
          companyName: targetCompany.displayName,
          dashboardPath,
          buyerName: session.user.name,
          buyerPhone: input.phone,
          buyerEmail: session.user.email,
          itemRequested: input.itemRequested,
          requestedAmount: input.requestedAmount,
          budget: input.budget,
          notes: input.notes,
        });
        sendTransactionalEmail({ kind: "lead.seller-notify", to: targetCompany.email, subject, html });
      } else {
        console.warn(
          `[email:lead.seller-notify] company ${targetCompanyId} has no email on file — supplier not notified for lead ${lead.id}`
        );
      }

      // In-app notification for every active team member, independent of
      // whether the company has an email on file.
      notifyCompanyMembers(targetCompanyId, {
        type: "LEAD_NEW",
        title: `New inquiry: ${input.itemRequested}`,
        body: `${session.user.name} requested ${input.requestedAmount}`,
        link: `${dashboardPath}?companyId=${targetCompanyId}`,
      });
    }
  }

  // No supplier company: the trade desk must answer. Besides the desk email
  // above, alert every admin in-app, linking to the trade-desk queue (audit
  // D1). Keyed by lead id, so a retried request never alerts twice; a reused
  // conversation was already alerted when it was created.
  if (!targetCompanyId && !reusableLead) {
    void createAdminNotifications(prisma, [
      {
        eventKey: `lead-desk:${lead.id}`,
        type: "LEAD_NEW",
        title: `Trade desk inquiry: ${input.itemRequested}`.slice(0, 180),
        body: `${session.user.name} · ${marketplaceLabel} · no supplier account, the trade desk must reply`.slice(0, 300),
        link: "/dashboard/leads?routing=desk",
      },
    ]).catch((error) => console.error("[notification:LEAD_NEW] trade desk alert FAILED:", error));
  }

  // Confirm receipt to the buyer so the platform doesn't feel silent.
  const { subject, html } = buyerLeadConfirmationEmail({
    targetCompanyName,
    buyerName: session.user.name,
    buyerPhone: input.phone,
    buyerEmail: session.user.email,
    itemRequested: input.itemRequested,
    requestedAmount: input.requestedAmount,
    budget: input.budget,
    notes: input.notes,
  });
  sendTransactionalEmail({ kind: "lead.buyer-confirm", to: session.user.email, subject, html });

  return {
    ok: true,
    status: 201,
    lead,
    reusedConversation: Boolean(reusableLead),
    delivery: targetCompanyId
      ? { channel: "SUPPLIER_INBOX", supplierName: targetCompanyName }
      : { channel: "TRADE_DESK" },
  };
}
