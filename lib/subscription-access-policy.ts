export type SubscriptionAccessRecord = {
  status: "ACTIVE" | "PENDING" | "EXPIRED" | "CANCELLED";
  endDate: Date | string;
};

/** Shared read-time rule: status alone never grants access after the window. */
export function isSubscriptionCurrentlyActive(
  subscription: SubscriptionAccessRecord,
  now = new Date()
) {
  return (
    subscription.status === "ACTIVE" &&
    new Date(subscription.endDate).getTime() >= now.getTime()
  );
}

export function effectiveSubscriptionStatus(
  subscription: SubscriptionAccessRecord,
  now = new Date()
) {
  if (subscription.status === "ACTIVE" && !isSubscriptionCurrentlyActive(subscription, now)) {
    return "EXPIRED" as const;
  }
  return subscription.status;
}
