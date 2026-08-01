import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveSingleDashboardDestination } from "../lib/dashboard-destination";

describe("dashboard destination resolver", () => {
  it("auto-opens the buyer dashboard when it is the only workspace", () => {
    assert.equal(
      resolveSingleDashboardDestination({
        hasBuyerWorkspace: true,
        hasAdminWorkspace: false,
        companyDestinations: [],
      }),
      "/mydashboard/buyer",
    );
  });

  it("auto-opens one company dashboard when it is the only workspace", () => {
    assert.equal(
      resolveSingleDashboardDestination({
        hasBuyerWorkspace: false,
        hasAdminWorkspace: false,
        companyDestinations: ["/mydashboard/local?companyId=company-1"],
      }),
      "/mydashboard/local?companyId=company-1",
    );
  });

  it("requires selection when buyer and company workspaces are both available", () => {
    assert.equal(
      resolveSingleDashboardDestination({
        hasBuyerWorkspace: true,
        hasAdminWorkspace: false,
        companyDestinations: ["/mydashboard/local?companyId=company-1"],
      }),
      null,
    );
  });

  it("requires selection when multiple company workspaces are available", () => {
    assert.equal(
      resolveSingleDashboardDestination({
        hasBuyerWorkspace: false,
        hasAdminWorkspace: false,
        companyDestinations: [
          "/mydashboard/local?companyId=company-1",
          "/mydashboard/international-b2b?companyId=company-2",
        ],
      }),
      null,
    );
  });

  it("auto-opens admin when it is the only authorized dashboard type", () => {
    assert.equal(
      resolveSingleDashboardDestination({
        hasBuyerWorkspace: false,
        hasAdminWorkspace: true,
        companyDestinations: [],
      }),
      "/dashboard",
    );
  });

  it("requires selection when admin and buyer dashboards are both available", () => {
    assert.equal(
      resolveSingleDashboardDestination({
        hasBuyerWorkspace: true,
        hasAdminWorkspace: true,
        companyDestinations: [],
      }),
      null,
    );
  });
});
