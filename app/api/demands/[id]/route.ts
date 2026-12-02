import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthSession, requireAuthApi } from "@/lib/require-auth";
import { publicDemandWhere, toPublicDemand } from "@/lib/demand-access";
import { demandUpdateSchema } from "@/lib/validation/demand";
import { revalidateTag } from "next/cache";
import { B2B_MARKETPLACE_CACHE_TAGS } from "@/lib/b2b-marketplace-data";

/** Public detail view of a single approved demand (contact still masked). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const demand = await prisma.buyerDemand.findFirst({
    where: { id, ...publicDemandWhere() },
    include: {
      company: { select: { id: true, displayName: true, countryCode: true, city: true } },
      _count: { select: { contactRequests: true } },
    },
  });
  if (!demand) {
    return NextResponse.json({ error: "Demand not found or no longer open." }, { status: 404 });
  }

  // Tell a signed-in supplier whether they've already asked, so the UI can show
  // the right state without leaking anything about other suppliers.
  const session = await getAuthSession();
  let myRequestStatus: string | null = null;
  if (session?.user?.id) {
    const mine = await prisma.demandContactRequest.findFirst({
      where: { demandId: id, userId: session.user.id },
      select: { status: true },
    });
    myRequestStatus = mine?.status ?? null;
  }

  return NextResponse.json({ demand: toPublicDemand(demand), myRequestStatus });
}

/** Buyer closes their own demand early. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;
  const { id } = await params;

  const body = await request.json().catch(() => null);
  const parsed = demandUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  }

  const demand = await prisma.buyerDemand.findUnique({ where: { id }, select: { userId: true, status: true } });
  if (!demand || demand.userId !== session.user.id) {
    return NextResponse.json({ error: "Demand not found." }, { status: 404 });
  }
  if (demand.status === "CLOSED") {
    return NextResponse.json({ error: "This demand is already closed." }, { status: 409 });
  }

  const updated = await prisma.buyerDemand.update({ where: { id }, data: { status: "CLOSED" } });
  revalidateTag(B2B_MARKETPLACE_CACHE_TAGS.demands, "max");
  return NextResponse.json({ demand: updated });
}
