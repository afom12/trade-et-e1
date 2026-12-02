import { z } from "zod";
import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { fail } from "@/lib/new-pkgcontroller/errors";
import { refundChapaTransaction } from "./client";
import { applyChapaRefund, reconcileChapaPackagePayment } from "./package-payments";

/** Admin views of the Chapa ledger. UNCLAIMED = paid onboarding with no workspace yet. */
export const chapaAdminFilters = ["NEEDS_REVIEW", "UNCLAIMED", "SUCCEEDED", "REFUNDED", "PENDING", "CLOSED", "ALL"] as const;
export type ChapaAdminFilter = typeof chapaAdminFilters[number];

export function chapaAdminWhere(filter: ChapaAdminFilter): Prisma.ChapaPaymentIntentWhereInput {
  switch (filter) {
    case "NEEDS_REVIEW":
      return { status: "NEEDS_REVIEW", resolvedAt: null };
    case "UNCLAIMED":
      return { purpose: "SELLER_ONBOARDING", status: "SUCCEEDED", claimedAt: null, resolvedAt: null };
    case "SUCCEEDED":
      return { status: "SUCCEEDED" };
    case "REFUNDED":
      return { OR: [{ status: "REFUNDED" }, { refundedAt: { not: null } }] };
    case "PENDING":
      return { status: { in: ["CREATED", "PENDING"] } };
    case "CLOSED":
      return { status: { in: ["FAILED", "CANCELLED", "EXPIRED"] } };
    default:
      return {};
  }
}

export async function listChapaPayments(filter: ChapaAdminFilter, page: number, limit: number, search?: string) {
  const where: Prisma.ChapaPaymentIntentWhereInput = {
    ...chapaAdminWhere(filter),
    ...(search
      ? {
          AND: [{
            OR: [
              { transactionReference: { contains: search, mode: "insensitive" } },
              { providerReference: { contains: search, mode: "insensitive" } },
              { user: { email: { contains: search, mode: "insensitive" } } },
              { company: { displayName: { contains: search, mode: "insensitive" } } },
            ],
          }],
        }
      : {}),
  };
  const [rows, total, counts] = await Promise.all([
    prisma.chapaPaymentIntent.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: { name: true, email: true } },
        company: { select: { displayName: true } },
        package: { select: { name: true } },
      },
    }),
    prisma.chapaPaymentIntent.count({ where }),
    Promise.all(
      (["NEEDS_REVIEW", "UNCLAIMED"] as const).map(async key => [
        key,
        await prisma.chapaPaymentIntent.count({ where: chapaAdminWhere(key) }),
      ] as const),
    ),
  ]);

  const planIds = [...new Set(rows.flatMap(row => row.newPkgPlanIds))];
  const plans = planIds.length
    ? await prisma.newPkgPlan.findMany({ where: { id: { in: planIds } }, select: { id: true, name: true } })
    : [];
  const planName = new Map(plans.map(plan => [plan.id, plan.name]));

  return {
    page,
    limit,
    total,
    counts: Object.fromEntries(counts),
    payments: rows.map(row => ({
      id: row.id,
      transactionReference: row.transactionReference,
      providerReference: row.providerReference,
      status: row.status,
      purpose: row.purpose,
      amount: row.amount.toString(),
      currency: row.currency,
      providerMode: row.providerMode,
      providerFee: row.providerFee?.toString() ?? null,
      failureReason: row.failureReason,
      createdAt: row.createdAt,
      paidAt: row.paidAt,
      claimedAt: row.claimedAt,
      refundedAt: row.refundedAt,
      refundAmount: row.refundAmount?.toString() ?? null,
      refundReference: row.refundReference,
      resolvedAt: row.resolvedAt,
      resolutionNote: row.resolutionNote,
      customer: { name: row.user.name, email: row.user.email },
      company: row.company?.displayName ?? null,
      packages: row.package
        ? [row.package.name]
        : row.newPkgPlanIds.map(id => planName.get(id) ?? id),
    })),
  };
}

const moneyString = z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Enter an amount like 1500 or 1500.50.");

export const chapaAdminActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reverify") }).strict(),
  z.object({ action: z.literal("resolve"), note: z.string().trim().min(3).max(500) }).strict(),
  z.object({
    action: z.literal("refund"),
    reason: z.string().trim().min(3).max(250),
    /** Omit for a full refund. */
    amount: moneyString.optional(),
    /** Partial refunds may keep the package; full refunds always revoke it. */
    revokeAccess: z.boolean().default(true),
  }).strict(),
]);
export type ChapaAdminAction = z.infer<typeof chapaAdminActionSchema>;

/**
 * Operator actions on one payment. Refunds go to Chapa first; access is revoked
 * only once Chapa has accepted the refund.
 */
export async function runChapaAdminAction(transactionReference: string, adminUserId: string, action: ChapaAdminAction) {
  const intent = await prisma.chapaPaymentIntent.findUnique({ where: { transactionReference } });
  if (!intent) return fail(404, "Payment not found.");

  if (action.action === "reverify") {
    // A payment held for review is re-run end to end (for example after an
    // archived package was restored). Unsettled payments are simply re-checked.
    if (intent.status === "NEEDS_REVIEW") {
      if (intent.resolvedAt) fail(409, "This payment was already resolved.");
      await prisma.chapaPaymentIntent.updateMany({
        where: { id: intent.id, status: "NEEDS_REVIEW" },
        data: { status: "PENDING", failureReason: null },
      });
    } else if (!["CREATED", "PENDING", "FAILED", "CANCELLED", "EXPIRED"].includes(intent.status)) {
      fail(409, "Only unsettled or in-review payments can be re-verified.");
    }
    return reconcileChapaPackagePayment(transactionReference);
  }

  if (action.action === "resolve") {
    if (intent.resolvedAt) fail(409, "This payment was already resolved.");
    return prisma.chapaPaymentIntent.update({
      where: { id: intent.id },
      data: { resolvedAt: new Date(), resolvedBy: adminUserId, resolutionNote: action.note },
    });
  }

  const refundable = intent.status === "SUCCEEDED" || (intent.status === "NEEDS_REVIEW" && intent.paidAt);
  if (!refundable) fail(409, "Only paid payments can be refunded.");
  if (intent.refundedAt) fail(409, "This payment already has a refund recorded.");
  if (action.amount && Number(action.amount) > Number(intent.amount)) {
    fail(400, "The refund cannot be larger than the payment.");
  }
  const fullRefund = !action.amount || Number(action.amount) === Number(intent.amount);

  const { refundReference } = await refundChapaTransaction(transactionReference, {
    amount: fullRefund ? undefined : action.amount,
    reason: action.reason,
    reference: `rf-${intent.id}`.slice(0, 64),
  });
  return applyChapaRefund(transactionReference, {
    actorId: `admin:${adminUserId}`,
    reason: action.reason,
    revokeAccess: fullRefund || action.revokeAccess,
    refundReference,
    refundAmount: fullRefund ? intent.amount.toString() : action.amount,
  });
}
