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

export function resolveUserBuyerStatus(input: {
  authenticated: boolean;
  userRole?: string | null;
  hasBuyerRoleRecord?: boolean;
  hasBuyerSubscription?: boolean;
  isSeller?: boolean;
}) {
  if (!input.authenticated) return false;
  if (input.isSeller) return false;
  const roleUpper = input.userRole?.toUpperCase();
  if (roleUpper === "SELLER" || roleUpper === "SUPPLIER" || roleUpper === "ADMIN") {
    return false;
  }
  return Boolean(
    roleUpper === "BUYER" ||
    input.hasBuyerRoleRecord ||
    input.hasBuyerSubscription ||
    roleUpper === "USER"
  );
}

