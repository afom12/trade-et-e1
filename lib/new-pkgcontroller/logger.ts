/**
 * Structured Logging and Observability for TradeEthiopia Package Manager.
 * Emits structured JSON events for audit, telemetry, alerting, and error diagnostics.
 */

export interface LogContext {
  module: "package-manager";
  actorId?: string;
  action?: string;
  subscriptionId?: string;
  planId?: string;
  companyId?: string;
  paymentReference?: string;
  [key: string]: unknown;
}

function emit(level: "INFO" | "WARN" | "ERROR", eventName: string, context: Record<string, unknown> = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event: eventName,
    module: "package-manager",
    ...context,
  };

  const output = JSON.stringify(entry);
  if (level === "ERROR") {
    console.error(output);
  } else if (level === "WARN") {
    console.warn(output);
  } else {
    console.log(output);
  }
}

export const logger = {
  adminAction(actorId: string, action: string, details: Record<string, unknown> = {}) {
    emit("INFO", "ADMIN_ACTION_PERFORMED", { actorId, action, ...details });
  },

  failedApproval(actorId: string, subscriptionId: string, reason: string, details: Record<string, unknown> = {}) {
    emit("WARN", "SUBSCRIPTION_APPROVAL_FAILED", { actorId, subscriptionId, reason, ...details });
  },

  duplicatePaymentAttempt(actorId: string, paymentReference: string, details: Record<string, unknown> = {}) {
    emit("WARN", "DUPLICATE_PAYMENT_REFERENCE_ATTEMPT", { actorId, paymentReference, ...details });
  },

  unexpectedStateTransition(actorId: string, subscriptionId: string, currentStatus: string, action: string) {
    emit("WARN", "UNEXPECTED_STATE_TRANSITION_ATTEMPT", { actorId, subscriptionId, currentStatus, action });
  },

  idempotentReplay(actorId: string, subscriptionId: string, action: string) {
    emit("INFO", "IDEMPOTENT_OPERATION_REPLAYED", { actorId, subscriptionId, action });
  },

  info(eventName: string, context?: Record<string, unknown>) {
    emit("INFO", eventName, context);
  },

  warn(eventName: string, context?: Record<string, unknown>) {
    emit("WARN", eventName, context);
  },

  error(eventName: string, context?: Record<string, unknown>) {
    emit("ERROR", eventName, context);
  },
};
