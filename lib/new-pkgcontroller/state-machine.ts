/**
 * Centralized State Machine for New PkgController Subscriptions.
 * Defines explicit statuses, valid transitions, and transition guards.
 */

export const SubscriptionStatuses = [
  "PENDING",
  "ACTIVE",
  "REJECTED",
  "CANCELLED",
  "EXPIRED",
  "REPLACED",
] as const;

export type SubscriptionStatus = typeof SubscriptionStatuses[number];

export const SubscriptionActions = [
  "REQUEST",
  "APPROVE",
  "REJECT",
  "CANCEL",
  "EXPIRE",
  "REPLACE",
  /** The buyer withdraws an unpaid request (for example a bank-transfer invoice). */
  "WITHDRAW",
] as const;

export type SubscriptionAction = typeof SubscriptionActions[number];

/**
 * Valid state transitions mapping:
 * fromStatus -> Record<action, toStatus>
 */
export const VALID_TRANSITIONS: Record<SubscriptionStatus, Partial<Record<SubscriptionAction, SubscriptionStatus>>> = {
  PENDING: {
    APPROVE: "ACTIVE",
    REJECT: "REJECTED",
    WITHDRAW: "CANCELLED",
  },
  ACTIVE: {
    CANCEL: "CANCELLED",
    EXPIRE: "EXPIRED",
    REPLACE: "REPLACED",
  },
  REJECTED: {},
  CANCELLED: {},
  EXPIRED: {},
  REPLACED: {},
};

export class InvalidStateTransitionError extends Error {
  constructor(
    public readonly currentStatus: string,
    public readonly action: string,
    message?: string
  ) {
    super(message ?? `Cannot perform action "${action}" on subscription with status "${currentStatus}".`);
    this.name = "InvalidStateTransitionError";
  }
}

/**
 * Returns whether a transition is allowed from `fromStatus` with `action`.
 */
export function canTransition(fromStatus: string, action: SubscriptionAction): boolean {
  if (!isValidStatus(fromStatus)) return false;
  return Boolean(VALID_TRANSITIONS[fromStatus as SubscriptionStatus][action]);
}

/**
 * Gets the next target status for an action, or throws InvalidStateTransitionError.
 */
export function getNextStatus(fromStatus: string, action: SubscriptionAction): SubscriptionStatus {
  if (!isValidStatus(fromStatus)) {
    throw new InvalidStateTransitionError(fromStatus, action, `Unknown subscription status "${fromStatus}".`);
  }
  const next = VALID_TRANSITIONS[fromStatus as SubscriptionStatus][action];
  if (!next) {
    throw new InvalidStateTransitionError(fromStatus, action);
  }
  return next;
}

export function isValidStatus(status: string): status is SubscriptionStatus {
  return (SubscriptionStatuses as readonly string[]).includes(status);
}

/**
 * Check whether an action on an already-processed subscription is an idempotent replay.
 */
export function isIdempotentReplay(
  current: { status: string; paymentReference?: string | null; paidAmount?: unknown },
  action: SubscriptionAction,
  input?: { paymentReference?: string | null; paidAmount?: unknown }
): boolean {
  if (action === "APPROVE" && current.status === "ACTIVE") {
    // If it's already active, check if payment reference matches (for paid plans)
    if (input?.paymentReference && current.paymentReference) {
      return input.paymentReference.trim() === current.paymentReference.trim();
    }
    // Free plan or matching amount
    return true;
  }
  if (action === "REJECT" && current.status === "REJECTED") {
    return true;
  }
  if (action === "CANCEL" && current.status === "CANCELLED") {
    return true;
  }
  return false;
}
