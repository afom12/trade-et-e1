import prisma from "@/lib/prisma";
import { getCompanyAccessLevel, mapBusinessTrackToPackageTrack } from "@/lib/company-access";
import type { BuyerDemand, Company, DemandContactRequest, Prisma } from "@/app/generated/prisma/client";

/** How long a demand stays on the public board before it stops being shown. */
export const DEMAND_DEFAULT_DURATION_DAYS = 30;
export const DEMAND_MAX_DURATION_DAYS = 90;

/** Ceiling on how many suppliers may reach one buyer through a single demand. */
export const DEMAND_DEFAULT_MAX_RESPONDERS = 10;
export const DEMAND_ABSOLUTE_MAX_RESPONDERS = 50;

export function demandExpiryFromNow(days = DEMAND_DEFAULT_DURATION_DAYS, now = new Date()) {
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 * A demand is only on the public board while approved and unexpired. Expiry is
 * evaluated at read time rather than by a job, so a lapsed demand disappears
 * immediately even if nothing has swept the table yet.
 */
export function publicDemandWhere(now = new Date()): Prisma.BuyerDemandWhereInput {
  return { status: "APPROVED", expiresAt: { gt: now } };
}

type DemandWithCounts = BuyerDemand & {
  company?: Pick<Company, "id" | "displayName" | "countryCode" | "city"> | null;
  _count?: { contactRequests: number };
};

export interface PublicDemand {
  id: string;
  title: string;
  description: string;
  category: string | null;
  quantity: string;
  budget: string | null;
  destination: string | null;
  track: string;
  createdAt: Date;
  expiresAt: Date;
  /** A label for the buyer, never their identity. */
  buyerLabel: string;
  responderCount: number;
  maxResponders: number;
  /** False once the responder cap is reached — no more credits can be spent. */
  acceptingResponses: boolean;
}

/**
 * Strips a demand down to what any visitor may see.
 *
 * Buyer name, phone and email never leave the server through this path — they
 * are released only by the accept endpoint, after the buyer chooses a supplier.
 * Masking happens here rather than in the UI because CSS is not an access
 * boundary (same reasoning as app/api/suppliers/route.ts).
 */
export function toPublicDemand(demand: DemandWithCounts): PublicDemand {
  const responderCount = demand._count?.contactRequests ?? 0;
  return {
    id: demand.id,
    title: demand.title,
    description: demand.description,
    category: demand.category,
    quantity: demand.quantity,
    budget: demand.budget,
    destination: demand.destination,
    track: demand.track,
    createdAt: demand.createdAt,
    expiresAt: demand.expiresAt,
    buyerLabel: demand.company?.displayName ?? "Verified buyer",
    responderCount,
    maxResponders: demand.maxResponders,
    acceptingResponses: responderCount < demand.maxResponders,
  };
}

export type ContactEligibility =
  | { ok: true; companyId: string; companyName: string }
  | { ok: false; code: ContactFailureCode; message: string };

export type ContactFailureCode =
  | "NO_COMPANY"
  | "TRACK_MISMATCH"
  | "NO_LEAD_ACCESS"
  | "OWN_DEMAND";

/**
 * Whether this user may spend a lead credit to reach the buyer behind a demand.
 *
 * Contacting a buyer is a seller action, so it is gated on the seller package's
 * `leadAccess` entitlement — the same flag the leads inbox uses. A supplier
 * without a package can see the board but not respond, which is the point: the
 * demand is the inventory that makes a seller package worth buying.
 */
export async function canCompanyContactDemand({
  userId,
  demand,
}: {
  userId: string;
  demand: Pick<BuyerDemand, "id" | "userId" | "track">;
}): Promise<ContactEligibility> {
  if (demand.userId === userId) {
    return { ok: false, code: "OWN_DEMAND", message: "This is your own demand." };
  }

  const memberships = await prisma.companyMember.findMany({
    where: { userId, status: "ACTIVE" },
    select: { company: { select: { id: true, displayName: true, businessTrack: true } } },
  });
  if (memberships.length === 0) {
    return {
      ok: false,
      code: "NO_COMPANY",
      message: "Register your company to respond to buyer demands.",
    };
  }

  // Match the demand's marketplace: a local wholesaler shouldn't be spending
  // credits on international demands they can't fulfil.
  const matching = memberships.find((m) => m.company.businessTrack === demand.track);
  if (!matching) {
    return {
      ok: false,
      code: "TRACK_MISMATCH",
      message: "This demand is for a different marketplace than your company.",
    };
  }

  const packageTrack = mapBusinessTrackToPackageTrack(matching.company.businessTrack);
  if (!packageTrack) {
    return {
      ok: false,
      code: "TRACK_MISMATCH",
      message: "This demand is for a different marketplace than your company.",
    };
  }

  const access = await getCompanyAccessLevel(matching.company.id, packageTrack);
  if (!access.hasLeadAccess) {
    return {
      ok: false,
      code: "NO_LEAD_ACCESS",
      message: "Buyer lead access is included with a paid package. Upgrade to contact buyers directly.",
    };
  }

  return { ok: true, companyId: matching.company.id, companyName: matching.company.displayName };
}

/** Contact details are released to a supplier only once the buyer accepts. */
export function revealedContact(
  demand: Pick<BuyerDemand, "contactName" | "contactPhone" | "contactEmail">,
  request: Pick<DemandContactRequest, "status">
) {
  if (request.status !== "ACCEPTED") return null;
  return {
    name: demand.contactName,
    phone: demand.contactPhone,
    email: demand.contactEmail,
  };
}
