import prisma from "@/lib/prisma";

/** Active member ids of every company the user belongs to (any role). */
export async function getActiveMemberCompanyIds(userId: string): Promise<string[]> {
  const memberships = await prisma.companyMember.findMany({
    where: { userId, status: "ACTIVE" },
    select: { companyId: true },
  });
  return memberships.map((m) => m.companyId);
}

/** All active user ids belonging to a company (for attributing team-submitted requests). */
export async function getActiveCompanyMemberUserIds(companyId: string): Promise<string[]> {
  const memberships = await prisma.companyMember.findMany({
    where: { companyId, status: "ACTIVE" },
    select: { userId: true },
  });
  return memberships.map((m) => m.userId);
}

/**
 * Checks the user is an ACTIVE member of the company with sufficient
 * privilege (OWNER/ADMIN) to take company-level actions like requesting a
 * package or managing listings/team.
 */
export async function requireCompanyManager(userId: string, companyId: string) {
  const membership = await prisma.companyMember.findUnique({
    where: { companyId_userId: { companyId, userId } },
  });

  if (!membership || membership.status !== "ACTIVE") return null;
  if (membership.role !== "OWNER" && membership.role !== "ADMIN") return null;
  return membership;
}

/** Checks the user is any ACTIVE member of the company (any role). */
export async function requireCompanyMember(userId: string, companyId: string) {
  const membership = await prisma.companyMember.findUnique({
    where: { companyId_userId: { companyId, userId } },
  });

  if (!membership || membership.status !== "ACTIVE") return null;
  return membership;
}
