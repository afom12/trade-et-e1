import prisma from "@/lib/prisma";
import { requireCompanyMember } from "@/lib/company-membership";
import { isAdminUser } from "@/lib/require-admin";
import type { BusinessTrack } from "@/app/generated/prisma/client";

export type LeadThreadRole = "BUYER" | "SELLER" | "ADMIN";

type SessionUser = { id: string; role?: string | null };

type CompanyRef = { id: string; displayName: string; email: string | null };

export type LeadThreadContext = {
  role: LeadThreadRole;
  lead: {
    id: string;
    name: string;
    email: string | null;
    itemRequested: string;
    track: BusinessTrack;
    userId: string | null;
    targetCompanyId: string | null;
    targetCompany: CompanyRef | null;
    user: { id: string; name: string; email: string } | null;
  };
  /**
   * The supplier side of this lead, resolved from `targetCompany` when set and
   * otherwise from the listing's owner. Callers should use this rather than
   * `lead.targetCompany` so threads on leads that were never routed still
   * attribute and notify the correct company.
   */
  sellerCompany: CompanyRef | null;
};

/**
 * Resolves what role (if any) the signed-in user plays on a given lead.
 *
 * The role is derived from the lead's own ownership records — never from
 * anything the client sends — so a caller cannot claim to be the seller on
 * someone else's lead. Returns null when the user has no relationship to the
 * lead, which callers must surface as a 403.
 */
export async function resolveLeadThreadAccess(
  leadId: string,
  user: SessionUser
): Promise<LeadThreadContext | null> {
  const record = await prisma.lead.findUnique({
    where: { id: leadId },
    select: {
      id: true,
      name: true,
      email: true,
      itemRequested: true,
      track: true,
      userId: true,
      targetCompanyId: true,
      targetCompany: { select: { id: true, displayName: true, email: true } },
      user: { select: { id: true, name: true, email: true } },
      // Listing owner is the fallback supplier when the lead was captured
      // before routing was derived server-side.
      b2bProduct: { select: { company: { select: { id: true, displayName: true, email: true } } } },
      localProduct: { select: { company: { select: { id: true, displayName: true, email: true } } } },
    },
  });

  if (!record) return null;

  const { b2bProduct, localProduct, ...lead } = record;
  const sellerCompany =
    lead.targetCompany ?? b2bProduct?.company ?? localProduct?.company ?? null;

  // The buyer who submitted it.
  if (lead.userId && lead.userId === user.id) {
    return { role: "BUYER", lead, sellerCompany };
  }

  // Any active member of the supplier company — whether the lead was routed
  // explicitly or is linked only through the listing they own.
  if (sellerCompany) {
    const membership = await requireCompanyMember(user.id, sellerCompany.id);
    if (membership) return { role: "SELLER", lead, sellerCompany };
  }

  // Platform admins can see and answer every thread.
  if (isAdminUser(user)) {
    return { role: "ADMIN", lead, sellerCompany };
  }

  return null;
}

/**
 * Who should be notified when someone posts a reply.
 *
 * A seller or admin reply goes to the buyer — preferring their account email,
 * falling back to the email captured on the lead itself, which is the only
 * channel available for anonymous (signed-out) submissions. A buyer reply goes
 * to the target company. Returns null when there is no reachable address.
 */
export function resolveReplyRecipient(
  ctx: LeadThreadContext,
  authorRole: LeadThreadRole
): { email: string; audience: "BUYER" | "SELLER" } | null {
  if (authorRole === "BUYER") {
    const email = ctx.sellerCompany?.email;
    return email ? { email, audience: "SELLER" } : null;
  }

  const email = ctx.lead.user?.email ?? ctx.lead.email;
  return email ? { email, audience: "BUYER" } : null;
}
