import { z } from "zod";
import type { Prisma } from "@/app/generated/prisma/client";

const statuses = ["PENDING", "ACTIVE", "EXPIRED", "CANCELLED", "REJECTED", "REPLACED"] as const;

export function statusFilter(status: string | null, now = new Date()): Prisma.NewPkgSubscriptionWhereInput {
  if (!status) return {};
  const value = z.enum(statuses).parse(status);
  if (value === "ACTIVE") return { status: "ACTIVE", startDate: { lte: now }, OR: [{ endDate: null }, { endDate: { gt: now } }] };
  if (value === "EXPIRED") return { OR: [{ status: "EXPIRED" }, { status: "ACTIVE", endDate: { lte: now } }] };
  return { status: value };
}

export function adminSubscriptionWhere(params: URLSearchParams, now = new Date()): Prisma.NewPkgSubscriptionWhereInput {
  const optionalText = z.string().trim().min(1).max(200).optional();
  const companyId = optionalText.parse(params.get("companyId") || undefined);
  const planId = optionalText.parse(params.get("planId") || undefined);
  const search = optionalText.parse(params.get("search")?.trim() || undefined);
  return {
    AND: [statusFilter(params.get("status"), now)],
    ...(companyId ? { companyId } : {}),
    ...(planId ? { planId } : {}),
    ...(search ? { OR: [
      { paymentReference: { contains: search, mode: "insensitive" } },
      { company: { displayName: { contains: search, mode: "insensitive" } } },
      { user: { email: { contains: search, mode: "insensitive" } } },
      { user: { name: { contains: search, mode: "insensitive" } } },
    ] } : {}),
  };
}
