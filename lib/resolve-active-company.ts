import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import type { BusinessTrack } from "@/app/generated/prisma/client";

/**
 * Resolves the active company for a dashboard sub-page: validates the user
 * has an ACTIVE membership in a company of the given business track,
 * preferring the requested companyId if provided. Redirects to the buyer
 * dashboard with an `upgrade=1` flag if the user has no eligible company, so
 * they see a "this is a buyer account" prompt instead of a silent bounce.
 */
export async function resolveActiveCompanyId(
  userId: string,
  businessTrack: BusinessTrack,
  requestedCompanyId?: string
): Promise<string> {
  const membership = requestedCompanyId
    ? await prisma.companyMember.findFirst({
        where: { userId, companyId: requestedCompanyId, status: "ACTIVE", company: { businessTrack } },
        select: { companyId: true },
      })
    : await prisma.companyMember.findFirst({
        where: { userId, status: "ACTIVE", company: { businessTrack } },
        select: { companyId: true },
      });

  if (!membership) {
    redirect("/mydashboard/buyer?upgrade=1");
  }

  return membership.companyId;
}
