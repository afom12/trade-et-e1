import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";
import { requireCompanyMember } from "@/lib/company-membership";
import {
  BUYER_RFQ_WINDOW_DAYS,
  UNLIMITED_THRESHOLD,
  getBuyerTrackRfqAccess,
} from "@/lib/buyer-access";
import {
  DEMAND_DEFAULT_MAX_RESPONDERS,
  demandExpiryFromNow,
  publicDemandWhere,
  toPublicDemand,
} from "@/lib/demand-access";
import { demandCreateSchema } from "@/lib/validation/demand";
import { revalidateTag } from "next/cache";
import { B2B_MARKETPLACE_CACHE_TAGS } from "@/lib/b2b-marketplace-data";

/**
 * Public demand board. Contact details are stripped server-side by
 * toPublicDemand — suppliers get them only after the buyer accepts them.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const trackParam = searchParams.get("track");
  const track = trackParam === "local_ecommerce" || trackParam === "international_b2b" ? trackParam : undefined;
  const category = searchParams.get("category")?.trim() || undefined;
  const search = searchParams.get("search")?.trim() || undefined;
  const limit = Math.min(Number(searchParams.get("limit")) || 20, 60);

  const demands = await prisma.buyerDemand.findMany({
    where: {
      ...publicDemandWhere(),
      ...(track ? { track } : {}),
      ...(category ? { category } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      company: { select: { id: true, displayName: true, countryCode: true, city: true } },
      _count: { select: { contactRequests: true } },
    },
  });

  return NextResponse.json({ demands: demands.map(toPublicDemand) });
}

/**
 * A buyer posts a demand. It lands in PENDING_REVIEW: an unmoderated board
 * fills with junk, and every junk post burns a supplier's paid lead credit.
 */
export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  // Burst guard on top of the package quota: stops double-submits and
  // scripted flooding (audit S3).
  const rateLimit = await consumeApiRateLimit({
    namespace: "buyer-demand-create",
    identity: getRequestIdentity(request, session.user.id),
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "You have posted several requests recently. Please wait before posting another.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = demandCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid demand." }, { status: 400 });
  }
  const { durationDays, companyId, ...data } = parsed.data;

  // Posting a buying request requires the matching package feature and limit.
  const { maxRfqs, rfqsUsed, hasActivePackage } = await getBuyerTrackRfqAccess(
    session.user.id,
    data.track
  );
  if (!hasActivePackage) {
    return NextResponse.json(
      {
        error: "Choose a buyer package that includes Post buying requests for this marketplace.",
        code: "BUYER_POST_REQUESTS_REQUIRED",
      },
      { status: 403 }
    );
  }
  if (maxRfqs < UNLIMITED_THRESHOLD && rfqsUsed >= maxRfqs) {
    return NextResponse.json(
      {
        error: `You've used all ${maxRfqs} sourcing requests available in the last ${BUYER_RFQ_WINDOW_DAYS} days.`,
        code: "RFQ_LIMIT_REACHED",
      },
      { status: 429 }
    );
  }

  if (companyId) {
    const membership = await requireCompanyMember(session.user.id, companyId);
    if (!membership) {
      return NextResponse.json({ error: "You aren't a member of that company." }, { status: 403 });
    }
  }

  const demand = await prisma.buyerDemand.create({
    data: {
      ...data,
      userId: session.user.id,
      companyId: companyId ?? null,
      expiresAt: demandExpiryFromNow(durationDays),
      maxResponders: DEMAND_DEFAULT_MAX_RESPONDERS,
    },
  });
  revalidateTag(B2B_MARKETPLACE_CACHE_TAGS.demands, "max");

  return NextResponse.json(
    {
      demand,
      message: "Your demand was submitted and is awaiting review. We'll publish it to suppliers shortly.",
    },
    { status: 201 }
  );
}
