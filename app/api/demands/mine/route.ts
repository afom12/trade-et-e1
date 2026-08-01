import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { getBuyerAccessLevel } from "@/lib/buyer-access";

/**
 * The buyer's own demands, including who has asked to be connected.
 *
 * Unlike the public board this returns the supplier's identity in full: the
 * buyer needs to know who is asking in order to decide, and the supplier
 * already chose to reveal themselves by spending a lead credit.
 */
export async function GET() {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const [demands, buyerAccess] = await Promise.all([prisma.buyerDemand.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      contactRequests: {
        orderBy: { createdAt: "desc" },
        include: {
          company: {
            select: {
              id: true,
              displayName: true,
              legalName: true,
              city: true,
              region: true,
              countryCode: true,
              phone: true,
              email: true,
              status: true,
            },
          },
        },
      },
    },
  }), getBuyerAccessLevel(session.user.id)]);

  const activeRequestTracks = new Set(
    buyerAccess.tracks
      .filter((track) => track.status === "ACTIVE" && track.canPostRequests)
      .map((track) => track.track)
  );

  const now = new Date();
  const shaped = demands.map((demand) => {
    const packageTrack =
      demand.track === "international_b2b" ? "INTERNATIONAL_B2B" : "LOCAL_B2B";
    const accessActive = activeRequestTracks.has(packageTrack);
    return {
    id: demand.id,
    title: demand.title,
    description: demand.description,
    category: demand.category,
    quantity: demand.quantity,
    budget: demand.budget,
    destination: demand.destination,
    track: demand.track,
    status: demand.status,
    moderationNote: demand.moderationNote,
    createdAt: demand.createdAt,
    expiresAt: demand.expiresAt,
    isExpired: demand.expiresAt <= now,
    maxResponders: demand.maxResponders,
    responderCount: demand.contactRequests.length,
    pendingCount: accessActive
      ? demand.contactRequests.filter((r) => r.status === "PENDING").length
      : 0,
    accessActive,
    contactRequests: accessActive ? demand.contactRequests.map((request) => ({
      id: request.id,
      status: request.status,
      message: request.message,
      createdAt: request.createdAt,
      respondedAt: request.respondedAt,
      company: {
        id: request.company.id,
        displayName: request.company.displayName,
        legalName: request.company.legalName,
        location: [request.company.city, request.company.region].filter(Boolean).join(", ") || null,
        verified: request.company.status === "VERIFIED",
        // Released only once the buyer accepts — mirrors how the buyer's own
        // details are withheld from suppliers until then.
        phone: request.status === "ACCEPTED" ? request.company.phone : null,
        email: request.status === "ACCEPTED" ? request.company.email : null,
      },
    })) : [],
  };
  });

  return NextResponse.json({ demands: shaped });
}
