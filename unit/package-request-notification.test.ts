import assert from "node:assert/strict";
import test from "node:test";
import { adminNotificationRecord } from "../features/notifications/server/notify";
import { packageRequestLink, packageRequestNotification } from "../lib/new-pkgcontroller/request-notifications";

const request = { id: "request-1", planName: "Growth", requestedBy: "Seller", createdAt: new Date("2026-10-20T08:00:00Z"), source: "manager" as const };

test("recovery and request submission use the same per-admin id without resetting read state", () => {
  const fresh = adminNotificationRecord(packageRequestNotification(request), "admin-1");
  const recovered = adminNotificationRecord(packageRequestNotification({ ...request }), "admin-1");
  assert.deepEqual(recovered, fresh);
  assert.equal("readAt" in recovered, false);
  assert.equal("eventKey" in recovered, false);
  assert.notEqual(adminNotificationRecord(packageRequestNotification(request), "admin-2").id, fresh.id);
});

test("separate requests and legacy requests cannot collide and link to their own managers", () => {
  const manager = adminNotificationRecord(packageRequestNotification(request), "admin-1");
  const legacy = adminNotificationRecord(packageRequestNotification({ ...request, source: "legacy" }), "admin-1");
  const second = adminNotificationRecord(packageRequestNotification({ ...request, id: "request-2" }), "admin-1");
  assert.equal(new Set([manager.id, legacy.id, second.id]).size, 3);
  assert.equal(manager.link, "/dashboard/package-manager?tab=requests");
  assert.equal(legacy.link, "/dashboard/packages");
});

test("card checkout recovery keeps its original timestamp and distinguishes payment from approval", () => {
  const alert = packageRequestNotification({ ...request, cardCheckout: true });
  assert.equal(alert.createdAt, request.createdAt);
  assert.equal(alert.body, "Seller — card checkout started");
  assert.equal(alert.type, "PACKAGE_REQUEST_PENDING");
});

test("older Package Manager alerts open the approval tab; other links are untouched", () => {
  assert.equal(packageRequestLink("PACKAGE_REQUEST_PENDING", "/dashboard/package-manager"), "/dashboard/package-manager?tab=requests");
  assert.equal(packageRequestLink("PACKAGE_REQUEST_PENDING", "/dashboard/packages"), "/dashboard/packages");
  assert.equal(packageRequestLink("PRODUCT_APPROVED", "/dashboard/package-manager"), "/dashboard/package-manager");
  assert.equal(packageRequestLink("PACKAGE_REQUEST_PENDING", null), null);
});
