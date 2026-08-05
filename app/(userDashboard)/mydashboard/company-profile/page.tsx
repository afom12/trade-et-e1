import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

/**
 * Legacy entry point for the company profile editor.
 *
 * The editor lives inside the seller dashboard so it keeps that dashboard's
 * sidebar and company switcher. This route stays as a stable shortcut and
 * forwards to the signed-in user's active company, rather than being a
 * second copy of the editor that can drift out of sync.
 */
export default async function CompanyProfileRedirectPage() {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const membership = await prisma.companyMember.findFirst({
    where: { userId: session.user.id, status: "ACTIVE" },
    orderBy: { joinedAt: "desc" },
    select: { companyId: true },
  });

  if (!membership) {
    redirect("/mydashboard");
  }

  redirect(`/mydashboard/seller/company-profile?companyId=${encodeURIComponent(membership.companyId)}`);
}
