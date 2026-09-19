type DashboardDestinationInput = {
  hasBuyerWorkspace: boolean;
  hasAdminWorkspace: boolean;
  companyDestinations: string[];
};

type RoleSelectionInput = {
  assignedRoleCount: number;
  companyCount: number;
  hasAdminWorkspace: boolean;
};

/** Show first-time role selection only when no persisted workspace exists. */
export function shouldShowRoleSelector({
  assignedRoleCount,
  companyCount,
  hasAdminWorkspace,
}: RoleSelectionInput) {
  return assignedRoleCount === 0 && companyCount === 0 && !hasAdminWorkspace;
}

/**
 * Auto-open a dashboard only when the account has exactly one authorized
 * workspace. Returning null means the server must render the workspace chooser.
 */
export function resolveSingleDashboardDestination({
  hasBuyerWorkspace,
  hasAdminWorkspace,
  companyDestinations,
}: DashboardDestinationInput): string | null {
  const destinations = [
    ...(hasBuyerWorkspace ? ["/mydashboard/buyer"] : []),
    ...companyDestinations,
    ...(hasAdminWorkspace ? ["/dashboard"] : []),
  ];

  return destinations.length === 1 ? destinations[0] : null;
}
