export const SUBSCRIPTION_REMINDER_MILESTONES = [30, 7, 1, 0] as const;

export function isCronRequestAuthorized(
  authorizationHeader: string | null,
  secret: string | undefined,
) {
  return Boolean(secret && authorizationHeader === `Bearer ${secret}`);
}

export function selectSubscriptionReminderMilestone(daysRemaining: number) {
  return [...SUBSCRIPTION_REMINDER_MILESTONES]
    .sort((a, b) => a - b)
    .find((milestone) => daysRemaining <= milestone);
}

export const REMINDER_WINDOW_DAYS = 30;

export function daysUntil(endDate: Date, now: Date) {
  return Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / 86_400_000));
}

export type NewPkgReminderSubscription = {
  id: string;
  companyId: string;
  status: string;
  marketplaces: string[];
  startDate: Date | null;
  endDate: Date | null;
};

/**
 * Package Manager subscriptions that should get an expiry reminder: running
 * now, ending within the reminder window, and not already followed by another
 * ACTIVE package (a scheduled renewal or an upgrade) that covers all of their
 * marketplaces past their end date. A free plan with no end date does not
 * count as a continuation of a paid package, so its holder is still reminded.
 * `companySubscriptions` holds the ACTIVE subscriptions of the candidates'
 * companies.
 */
export function selectNewPkgReminderCandidates<T extends NewPkgReminderSubscription>(
  companySubscriptions: T[],
  now: Date,
): T[] {
  const windowEnd = now.getTime() + REMINDER_WINDOW_DAYS * 86_400_000;
  return companySubscriptions.filter((sub) => {
    if (sub.status !== "ACTIVE" || !sub.startDate || sub.startDate > now || !sub.endDate) return false;
    const end = sub.endDate.getTime();
    if (end < now.getTime() || end > windowEnd) return false;
    const continued = companySubscriptions.some(
      (other) =>
        other.id !== sub.id &&
        other.companyId === sub.companyId &&
        other.status === "ACTIVE" &&
        other.endDate !== null &&
        other.endDate.getTime() > end &&
        sub.marketplaces.every((m) => other.marketplaces.includes(m)),
    );
    return !continued;
  });
}
