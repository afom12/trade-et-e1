import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getActiveMemberCompanyIds } from "@/lib/company-membership";

/**
 * Lead → supplier routing.
 *
 * A lead only reaches a supplier's inbox through `Lead.targetCompanyId`. That
 * column used to be filled in purely from whatever the buyer's form happened to
 * send, so any entry point that forgot to pass it created a lead that saved
 * successfully, emailed the admin desk, told the buyer "thank you" — and was
 * then invisible to the supplier forever.
 *
 * Routing is derived here from the listing instead, so it cannot depend on the
 * client remembering to send the right field.
 */

export type ListingTrack = "international_b2b" | "local_ecommerce";

/**
 * The company to attribute a new listing to, for the member posting it.
 *
 * Used at creation time only, where the authenticated poster is by definition
 * the owner. Ownership is deliberately never inferred this way after the fact:
 * the legacy catalog was bulk-imported under a single operator account, so
 * reading `userId` off an existing row says who typed it in, not whose business
 * it is. Returns null when the poster's company is ambiguous.
 *
 * Where a poster belongs to several companies, the listing's marketplace
 * narrows them: a B2B export listing belongs to their `international_b2b`
 * company, a local wholesale listing to their `local_ecommerce` one.
 */
export async function resolvePosterCompanyId(
  userId: string,
  listingTrack: ListingTrack
): Promise<string | null> {
  const companyIds = await getActiveMemberCompanyIds(userId);
  if (companyIds.length === 0) return null;
  if (companyIds.length === 1) return companyIds[0];

  const matching = await prisma.company.findMany({
    where: { id: { in: companyIds }, businessTrack: listingTrack },
    select: { id: true },
  });
  return matching.length === 1 ? matching[0].id : null;
}

/**
 * Resolves which company should receive a lead, from the listing it points at.
 *
 * Returns null when the lead targets no listing, the listing is gone, or the
 * listing belongs to no company — bulk-imported catalog rows have no owning
 * supplier, and inquiries against them correctly stay with the admin desk
 * rather than being guessed into some company's inbox.
 */
export async function resolveTargetCompanyId(input: {
  b2bProductId?: string | null;
  localProductId?: string | null;
  /**
   * Africa Trade catalogue listing. Its owner is `AfricaProduct.companyId`;
   * unlinked catalogue rows return null and stay with the trade desk.
   *
   * Africa leads are deliberately NOT matched by listing ownership in
   * `companyInboxLeadFilter`: if an admin links a catalogue row to a supplier
   * later, inquiries the buyer sent to the trade desk (with their contact
   * details) must not appear in that supplier's inbox retroactively.
   */
  africaProductId?: string | null;
}): Promise<string | null> {
  if (input.africaProductId) {
    const product = await prisma.africaProduct.findUnique({
      where: { id: input.africaProductId },
      select: { companyId: true },
    });
    return product?.companyId ?? null;
  }

  if (input.b2bProductId) {
    const product = await prisma.b2bProduct.findUnique({
      where: { id: input.b2bProductId },
      select: { companyId: true },
    });
    return product?.companyId ?? null;
  }

  if (input.localProductId) {
    const product = await prisma.localProduct.findUnique({
      where: { id: input.localProductId },
      select: { companyId: true },
    });
    return product?.companyId ?? null;
  }

  return null;
}

/**
 * Matches every lead a company should see in its inbox.
 *
 * Ownership via the listing is accepted alongside the denormalised
 * `targetCompanyId` so that leads captured before routing was derived — and any
 * that slip through with a null target — still surface to the right supplier
 * without needing a data migration first.
 */
export function companyInboxLeadFilter(companyId: string): Prisma.LeadWhereInput {
  return {
    OR: [
      { targetCompanyId: companyId },
      { b2bProduct: { companyId } },
      { localProduct: { companyId } },
    ],
  };
}

/**
 * Whether `companyId` is the supplier side of this lead — the authorisation
 * check behind status updates and seller replies. Mirrors
 * `companyInboxLeadFilter` so anything visible in the inbox is also actionable.
 */
export function isCompanyLeadOwner(
  lead: {
    targetCompanyId: string | null;
    b2bProduct?: { companyId: string | null } | null;
    localProduct?: { companyId: string | null } | null;
  },
  companyId: string
): boolean {
  return (
    lead.targetCompanyId === companyId ||
    lead.b2bProduct?.companyId === companyId ||
    lead.localProduct?.companyId === companyId
  );
}
