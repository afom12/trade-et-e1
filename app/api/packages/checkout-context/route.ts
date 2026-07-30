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

  const businessTrack =
    parsed.data.track === "INTERNATIONAL_B2B" ? "international_b2b" : "local_ecommerce";

  const memberships = await prisma.companyMember.findMany({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
      company: { businessTrack },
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
        },
      },
    },
    orderBy: { company: { displayName: "asc" } },
  });

  return NextResponse.json({
    companies: memberships
      .filter(({ role }) => role === "OWNER" || role === "ADMIN")
      .map(({ company, role }) => ({ ...company, role })),
    hasTrackCompany: memberships.length > 0,
    setupUrl:
      parsed.data.track === "INTERNATIONAL_B2B"
        ? "/onboarding/international-b2b"
        : "/onboarding/local-ecommerce",
  });
}
