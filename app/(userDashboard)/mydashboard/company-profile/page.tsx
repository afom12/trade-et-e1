import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";


/**
 * Legacy entry point for the company profile editor.
 *
 * The editor lives inside each seller track's dashboard so it keeps that
 * track's sidebar and company switcher. This route stays as a stable shortcut
 * and forwards to whichever track the signed-in user actually manages, rather
 * than being a second copy of the editor that can drift out of sync.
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
    select: { companyId: true, company: { select: { businessTrack: true } } },
  });

  if (!membership) {
    redirect("/mydashboard");
  }

  const query = `?companyId=${encodeURIComponent(membership.companyId)}`;

  if (membership.company.businessTrack === "international_b2b") {
    redirect(`/mydashboard/international-b2b/company-profile${query}`);
  }

  if (membership.company.businessTrack === "local_ecommerce") {
    redirect(`/mydashboard/local/company-profile${query}`);
  }

  redirect("/mydashboard");
}
