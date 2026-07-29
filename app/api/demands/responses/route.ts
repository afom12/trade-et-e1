import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { getActiveMemberCompanyIds } from "@/lib/company-membership";
import { revealedContact } from "@/lib/demand-access";

/**
 * Demands this user's companies have responded to, with the buyer's contact
 * details filled in only for accepted requests.
 */
export async function GET() {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const companyIds = await getActiveMemberCompanyIds(session.user.id);
  if (companyIds.length === 0) {
    return NextResponse.json({ responses: [] });
  }

  const requests = await prisma.demandContactRequest.findMany({
    where: { companyId: { in: companyIds } },
    orderBy: { createdAt: "desc" },
    include: {
      demand: true,
      company: { select: { id: true, displayName: true } },
    },
  });

  const responses = requests.map((request) => ({
    id: request.id,
    status: request.status,
    message: request.message,
    createdAt: request.createdAt,
    respondedAt: request.respondedAt,
    company: request.company,
    demand: {
      id: request.demand.id,
      title: request.demand.title,
      quantity: request.demand.quantity,
      budget: request.demand.budget,
      destination: request.demand.destination,
      track: request.demand.track,
      status: request.demand.status,
      expiresAt: request.demand.expiresAt,
    },
    buyerContact: revealedContact(request.demand, request),
  }));

  return NextResponse.json({ responses });
}
