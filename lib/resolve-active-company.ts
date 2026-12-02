import { cache } from "react";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import type { BusinessTrack } from "@/app/generated/prisma/client";

/**
 * Every active company (any track) the user belongs to, with the fields the
 * dashboard layout/switcher need. `cache()`'d so the layout and whatever page
 * is rendering alongside it share one query per request instead of each
 * hitting the DB separately — the same idiom `lib/require-auth.ts` uses for
 * `getAuthSession()`.
 */
export const getActiveCompanies = cache(async (userId: string) => {
  const memberships = await prisma.companyMember.findMany({
    where: { userId, status: "ACTIVE" },
    select: {
      company: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
          businessTrack: true,
          status: true,
          suspensionReason: true,
          verification: { select: { status: true } },
        },
      },
    },
    orderBy: { company: { createdAt: "desc" } },
  });

  return memberships.map((m) => ({
    id: m.company.id,
    displayName: m.company.displayName,
    legalName: m.company.legalName,
    businessTrack: m.company.businessTrack,
    verificationStatus: m.company.verification?.status ?? "NOT_SUBMITTED",
    /** Locked by an admin: listings hidden, posting and messaging paused. */
    locked: m.company.status === "SUSPENDED",
    lockReason: m.company.suspensionReason,
  }));
});

/**
 * Resolves the active company for a dashboard sub-page.
 * Finds the user's active company membership. If requestedCompanyId is given,
 * validates membership in that specific company. If businessTrack is given,
 * prefers a company with that track, falling back to any active seller company.
 *
 * Only redirects to the buyer upgrade page if the user has ZERO active companies.
 *
 * `cache()`'d per request: a layout and the page it wraps both resolving the
 * active company (as they do on every dashboard navigation, since `companyId`
 * is a search param and forces dynamic rendering) collapse into one DB query
 * instead of two.
 */
export const resolveActiveCompanyId = cache(async function resolveActiveCompanyId(
  userId: string,
  businessTrack?: BusinessTrack,
  requestedCompanyId?: string
): Promise<string> {
  const companies = await getActiveCompanies(userId);

  // 1. Validate explicit requestedCompanyId
  if (requestedCompanyId) {
    const match = companies.find((c) => c.id === requestedCompanyId);
    if (match) return match.id;
  }

  // 2. Prefer company matching businessTrack
  if (businessTrack) {
    const trackMatch = companies.find((c) => c.businessTrack === businessTrack);
    if (trackMatch) return trackMatch.id;
  }

  // 3. Fallback: any active company membership for this user
  if (companies.length === 0) {
    redirect("/mydashboard/buyer?upgrade=1");
  }

  return companies[0].id;
});

/**
 * Like `resolveActiveCompanyId` but returns `null` instead of redirecting when
 * the user has no eligible company.
 */
export const tryResolveCompanyId = cache(async function tryResolveCompanyId(
  userId: string,
  businessTrack?: BusinessTrack,
  requestedCompanyId?: string
): Promise<string | null> {
  const companies = await getActiveCompanies(userId);

  if (requestedCompanyId) {
    const match = companies.find((c) => c.id === requestedCompanyId);
    if (match) return match.id;
  }

  if (businessTrack) {
    const trackMatch = companies.find((c) => c.businessTrack === businessTrack);
    if (trackMatch) return trackMatch.id;
  }

  return companies[0]?.id ?? null;
});
