import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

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
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const companyId = resolvedParams.id;

    if (!companyId) {
      return NextResponse.json({ error: "Missing company ID" }, { status: 400 });
    }

    const body = await req.json();
    const { reviewerName, reviewerCountry, rating, comment } = body;

    if (typeof reviewerName !== "string" || !reviewerName.trim()) {
      return NextResponse.json({ error: "Your name is required." }, { status: 400 });
    }
    if (typeof comment !== "string" || comment.trim().length < 10) {
      return NextResponse.json(
        { error: "Please write at least 10 characters of feedback." },
        { status: 400 }
      );
    }

    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { id: true },
    });

    if (!company) {
      return NextResponse.json({ error: "Company not found." }, { status: 404 });
    }

    const session = await auth.api.getSession({ headers: await headers() });
    const authorId = session?.user?.id ?? null;

    // One review per signed-in buyer, so a rating can't be inflated by repeat
    // submissions from the same account.
    if (authorId) {
      const existing = await prisma.companyReview.findFirst({
        where: { companyId, authorId },
        select: { id: true },
      });
      if (existing) {
        return NextResponse.json(
          { error: "You have already reviewed this supplier." },
          { status: 409 }
        );
      }
    }

    // "Verified Buyer" means the reviewer actually transacted with this
    // company — a signed-in user who has sent it an inquiry. It is never
    // granted to anonymous submissions.
    let isVerifiedBuyer = false;
    if (authorId) {
      const priorContact = await prisma.lead.findFirst({
        where: { targetCompanyId: companyId, userId: authorId },
        select: { id: true },
      });
      isVerifiedBuyer = Boolean(priorContact);
    }

    const newReview = await prisma.companyReview.create({
      data: {
        companyId,
        authorId,
        reviewerName: reviewerName.trim().slice(0, 120),
        reviewerCountry:
          typeof reviewerCountry === "string" && reviewerCountry.trim()
            ? reviewerCountry.trim().slice(0, 80)
            : "",
        rating: Math.max(1, Math.min(5, Math.round(Number(rating)) || 5)),
        comment: comment.trim().slice(0, 2000),
        isVerifiedBuyer,
      },
    });

    return NextResponse.json({
      success: true,
      review: newReview,
    });
  } catch (error) {
    console.error("POST /api/company/[id]/reviews error:", error);
    return NextResponse.json(
      { error: "Failed to submit review" },
      { status: 500 }
    );
  }
}
