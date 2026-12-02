import prisma from "@/lib/prisma";
import type { BusinessTrack } from "@/app/generated/prisma/client";

/**
 * Loads the company workspace behind a dashboard "Company Profile" page.
 *
 * The whole Company row is fetched rather than a field list: the profile editor
 * round-trips every storefront column, and a `select` that misses one would
 * hand the editor a blank input that then overwrites live data on save.
 */
export async function loadCompanyProfileWorkspace({
  userId,
  businessTrack,
  companyId,
}: {
  userId: string;
  /** A company can hold packages for either track, so this is optional — omit it to match any active company. */
  businessTrack?: BusinessTrack;
  companyId?: string;
}) {
  const membership = await prisma.companyMember.findFirst({
    where: {
      userId,
      status: "ACTIVE",
      ...(businessTrack ? { company: { businessTrack } } : {}),
      ...(companyId ? { companyId } : {}),
    },
    select: { companyId: true, role: true },
  });

  if (!membership) return null;

  const company = await prisma.company.findUnique({
    where: { id: membership.companyId },
    include: {
      verification: { select: { status: true } },
      documents: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          fileUrl: true,
          originalFileName: true,
          mimeType: true,
          status: true,
          issueDate: true,
          expiryDate: true,
          createdAt: true,
          uploadedBy: { select: { name: true, email: true } },
        },
      },
      _count: { select: { members: true, documents: true } },
    },
  });

  if (!company) return null;

  return { company, role: membership.role };
}

export type CompanyProfileWorkspace = NonNullable<
  Awaited<ReturnType<typeof loadCompanyProfileWorkspace>>
>;
