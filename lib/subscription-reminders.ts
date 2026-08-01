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
