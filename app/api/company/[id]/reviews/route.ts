import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { consumeApiRateLimit, getRequestIdentity } from "@/lib/api-rate-limit";

// GET /api/company/[id]/reviews - Real buyer reviews for a company
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const companyId = resolvedParams.id;

    if (!companyId) {
      return NextResponse.json({ error: "Missing company ID" }, { status: 400 });
    }

    const [reviews, aggregate] = await Promise.all([
      prisma.companyReview.findMany({
        where: { companyId },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          author: { select: { id: true, name: true, image: true } },
        },
      }),
      prisma.companyReview.aggregate({
        where: { companyId },
        _avg: { rating: true },
        _count: { _all: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      reviews,
      totalCount: aggregate._count._all,
      // Null rather than a flattering default when nobody has reviewed yet.
      avgRating: aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(1)) : null,
    });
  } catch (error) {
    console.error("GET /api/company/[id]/reviews error:", error);
    return NextResponse.json(
      { error: "Failed to fetch company reviews" },
      { status: 500 }
    );
  }
}

// POST /api/company/[id]/reviews - Submit a buyer review
/** Reviews per signed-in user per day, across all companies (audit S3). */
const REVIEW_RATE_LIMIT = 10;

const reviewSchema = z.object({
  reviewerCountry: z.string().trim().max(80).optional().default(""),
  rating: z.coerce.number().int("Rating must be a whole number from 1 to 5.").min(1, "Rating must be from 1 to 5.").max(5, "Rating must be from 1 to 5."),
  comment: z.string().trim().min(10, "Please write at least 10 characters of feedback.").max(2000, "Reviews are limited to 2000 characters."),
});

/**
 * POST /api/company/[id]/reviews — audit D3 / S3:
 *   - signed-in accounts only, and the account's own name is shown (a typed
 *     name cannot impersonate another business);
 *   - one review per account per company, enforced in a serializable
 *     transaction so two parallel requests cannot both pass the check;
 *   - members of the company cannot review it;
 *   - invalid ratings are rejected instead of becoming 5 stars;
 *   - rate limited per account.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: companyId } = await params;
    if (!companyId) {
      return NextResponse.json({ error: "Missing company ID" }, { status: 400 });
    }

    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Please sign in to review this supplier.", code: "SIGN_IN_REQUIRED" },
        { status: 401 }
      );
    }
    const authorId = session.user.id;

    const rateLimit = await consumeApiRateLimit({
      namespace: "company-review",
      identity: getRequestIdentity(req, authorId),
      limit: REVIEW_RATE_LIMIT,
      windowMs: 24 * 60 * 60 * 1000,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "You have posted many reviews today. Please try again tomorrow.", code: "RATE_LIMITED" },
        { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } }
      );
    }

    const parsed = reviewSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid review." }, { status: 400 });
    }

    const company = await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } });
    if (!company) {
      return NextResponse.json({ error: "Company not found." }, { status: 404 });
    }

    const member = await prisma.companyMember.findFirst({
      where: { companyId, userId: authorId },
      select: { userId: true },
    });
    if (member) {
      return NextResponse.json(
        { error: "You cannot review a company you belong to.", code: "OWN_COMPANY" },
        { status: 403 }
      );
    }

    // "Verified buyer" = this account sent the company an inquiry first.
    const priorContact = await prisma.lead.findFirst({
      where: { targetCompanyId: companyId, userId: authorId },
      select: { id: true },
    });

    const outcome = await prisma.$transaction(
      async (tx) => {
        const existing = await tx.companyReview.findFirst({ where: { companyId, authorId }, select: { id: true } });
        if (existing) return { duplicate: true as const };
        const review = await tx.companyReview.create({
          data: {
            companyId,
            authorId,
            reviewerName: (session.user.name || "TradeEthiopia member").trim().slice(0, 120),
            reviewerCountry: parsed.data.reviewerCountry.slice(0, 80),
            rating: parsed.data.rating,
            comment: parsed.data.comment,
            isVerifiedBuyer: Boolean(priorContact),
          },
        });
        return { duplicate: false as const, review };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    if (outcome.duplicate) {
      return NextResponse.json({ error: "You have already reviewed this supplier.", code: "ALREADY_REVIEWED" }, { status: 409 });
    }
    return NextResponse.json({ success: true, review: outcome.review });
  } catch (error) {
    // A serialization conflict means a parallel request from the same account won.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return NextResponse.json({ error: "You have already reviewed this supplier.", code: "ALREADY_REVIEWED" }, { status: 409 });
    }
    console.error("POST /api/company/[id]/reviews error:", error);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
