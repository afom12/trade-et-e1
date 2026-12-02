import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

const checkoutContextSchema = z.object({
  track: z.enum(["INTERNATIONAL_B2B", "LOCAL_B2B"]),
});

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = checkoutContextSchema.safeParse({
    track: new URL(request.url).searchParams.get("track"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "A valid package track is required." }, { status: 400 });
  }

  // A company can hold packages for both tracks (see lib/company-access.ts),
  // so eligibility isn't restricted to companies whose native businessTrack
  // happens to match the track being purchased.
  const memberships = await prisma.companyMember.findMany({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
    },
    select: {
      role: true,
      company: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
          status: true,
          businessTrack: true,
          countryCode: true,
          subscriptions: {
            where: {
              OR: [
                { status: "PENDING" },
                // requestsRemaining > 0: an exhausted lead allowance frees the
                // company up to buy again before endDate, mirroring the same
                // rule enforced in /api/packages/stripe.
                { status: "ACTIVE", endDate: { gte: new Date() }, requestsRemaining: { gt: 0 } },
              ],
              package: {
                audience: "SELLER",
                track: parsed.data.track,
              },
            },
            select: {
              status: true,
              package: { select: { name: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
    orderBy: { company: { displayName: "asc" } },
  });

  return NextResponse.json({
    companies: memberships
      .filter(({ role }) => role === "OWNER" || role === "ADMIN")
      .map(({ company, role }) => {
        const [subscription] = company.subscriptions;
        return {
          id: company.id,
          displayName: company.displayName,
          legalName: company.legalName,
          status: company.status,
          businessTrack: company.businessTrack,
          countryCode: company.countryCode,
          role,
          subscription: subscription
            ? { status: subscription.status, packageName: subscription.package.name }
            : null,
        };
      }),
    hasTrackCompany: memberships.length > 0,
    setupUrl:
      parsed.data.track === "INTERNATIONAL_B2B"
        ? "/onboarding/international-b2b"
        : "/onboarding/local-ecommerce",
  });
}
