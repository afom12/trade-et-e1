import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import type { BusinessTrack } from "@/app/generated/prisma/client";

/**
 * Resolves the active company for a dashboard sub-page.
 * Finds the user's active company membership. If requestedCompanyId is given,
 * validates membership in that specific company. If businessTrack is given,
 * prefers a company with that track, falling back to any active seller company.
 * 
 * Only redirects to the buyer upgrade page if the user has ZERO active companies.
 */
export async function resolveActiveCompanyId(
  userId: string,
  businessTrack?: BusinessTrack,
  requestedCompanyId?: string
): Promise<string> {
  // 1. Validate explicit requestedCompanyId
  if (requestedCompanyId) {
    const membership = await prisma.companyMember.findFirst({
      where: { userId, companyId: requestedCompanyId, status: "ACTIVE" },
      select: { companyId: true },
    });
    if (membership) return membership.companyId;
  }

  // 2. Prefer company matching businessTrack
  if (businessTrack) {
    const trackMembership = await prisma.companyMember.findFirst({
      where: { userId, status: "ACTIVE", company: { businessTrack } },
      select: { companyId: true },
    });
    if (trackMembership) return trackMembership.companyId;
  }

  // 3. Fallback: Any active seller company membership for this user
  const anyMembership = await prisma.companyMember.findFirst({
    where: { userId, status: "ACTIVE" },
    select: { companyId: true },
  });

  if (!anyMembership) {
    redirect("/mydashboard/buyer?upgrade=1");
  }

  return anyMembership.companyId;
}

/**
 * Like `resolveActiveCompanyId` but returns `null` instead of redirecting when
 * the user has no eligible company.
 */
export async function tryResolveCompanyId(
  userId: string,
  businessTrack?: BusinessTrack,
  requestedCompanyId?: string
): Promise<string | null> {
  if (requestedCompanyId) {
    const membership = await prisma.companyMember.findFirst({
      where: { userId, companyId: requestedCompanyId, status: "ACTIVE" },
      select: { companyId: true },
    });
    if (membership) return membership.companyId;
  }

  if (businessTrack) {
    const trackMembership = await prisma.companyMember.findFirst({
      where: { userId, status: "ACTIVE", company: { businessTrack } },
      select: { companyId: true },
    });
    if (trackMembership) return trackMembership.companyId;
  }

  const anyMembership = await prisma.companyMember.findFirst({
    where: { userId, status: "ACTIVE" },
    select: { companyId: true },
  });

  return anyMembership?.companyId ?? null;
}
