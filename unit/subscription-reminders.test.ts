import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isCronRequestAuthorized,
  selectSubscriptionReminderMilestone,
} from "../lib/subscription-reminders";

describe("subscription reminder scheduling", () => {
  it("requires an exact bearer secret", () => {
    assert.equal(isCronRequestAuthorized("Bearer secret", "secret"), true);
    assert.equal(isCronRequestAuthorized("Bearer wrong", "secret"), false);
    assert.equal(isCronRequestAuthorized(null, "secret"), false);
    assert.equal(isCronRequestAuthorized("Bearer secret", undefined), false);
  });

  it("selects the nearest eligible reminder milestone", () => {
    assert.equal(selectSubscriptionReminderMilestone(30), 30);
    assert.equal(selectSubscriptionReminderMilestone(25), 30);
    assert.equal(selectSubscriptionReminderMilestone(7), 7);
    assert.equal(selectSubscriptionReminderMilestone(2), 7);
    assert.equal(selectSubscriptionReminderMilestone(1), 1);
    assert.equal(selectSubscriptionReminderMilestone(0), 0);
    assert.equal(selectSubscriptionReminderMilestone(31), undefined);
  });
});
