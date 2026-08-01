export type BuyerSubscriptionState = {
  status: string;
  endDate: Date;
  package: { isActive: boolean };
};

export function isBuyerSubscriptionActive(
  subscription: BuyerSubscriptionState,
  now = new Date()
) {
  return (
    subscription.status === "ACTIVE" &&
    subscription.package.isActive &&
    subscription.endDate >= now
  );
}
