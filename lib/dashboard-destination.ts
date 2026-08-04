type DashboardDestinationInput = {
  hasBuyerWorkspace: boolean;
  hasAdminWorkspace: boolean;
  companyDestinations: string[];
};

/**
 * Auto-open a dashboard: if the account has a seller company, prioritize opening
 * the seller company dashboard directly. Otherwise auto-open buyer/admin dashboard
 * if it's the single authorized workspace.
 */
export function resolveSingleDashboardDestination({
  hasBuyerWorkspace,
  hasAdminWorkspace,
  companyDestinations,
}: DashboardDestinationInput): string | null {
  // If the user is a seller with exactly one company (and not an admin), go straight to seller workspace
  if (companyDestinations.length === 1 && !hasAdminWorkspace) {
    return companyDestinations[0];
  }

  const destinations = [
    ...(hasBuyerWorkspace ? ["/mydashboard/buyer"] : []),
    ...companyDestinations,
    ...(hasAdminWorkspace ? ["/dashboard"] : []),
  ];

  return destinations.length === 1 ? destinations[0] : null;
}
