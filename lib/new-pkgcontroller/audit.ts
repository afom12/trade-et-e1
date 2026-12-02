import { Prisma } from "@/app/generated/prisma/client";
import { logger } from "./logger";

type Tx = Prisma.TransactionClient;

export interface AuditEventInput {
  subscriptionId: string;
  actorId: string;
  action: string;
  eventType?: string;
  note?: string | null;
  previousStatus?: string | null;
  newStatus?: string | null;
  previousSubscriptionId?: string | null;
  replacementSubscriptionId?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Persists an enriched audit event with full backward-compatibility
 * and emits a structured log event.
 */
export async function recordAuditEvent(tx: Tx, input: AuditEventInput) {
  const event = await tx.newPkgEvent.create({
    data: {
      subscriptionId: input.subscriptionId,
      actorId: input.actorId,
      action: input.action,
      eventType: input.eventType ?? input.action,
      note: input.note ?? null,
      previousStatus: input.previousStatus ?? null,
      newStatus: input.newStatus ?? null,
      previousSubscriptionId: input.previousSubscriptionId ?? null,
      replacementSubscriptionId: input.replacementSubscriptionId ?? null,
      metadata: input.metadata ? (input.metadata as Prisma.InputJsonValue) : Prisma.DbNull,
    },
  });

  logger.adminAction(input.actorId, input.action, {
    subscriptionId: input.subscriptionId,
    previousStatus: input.previousStatus,
    newStatus: input.newStatus,
    note: input.note,
    eventId: event.id,
  });

  return event;
}
