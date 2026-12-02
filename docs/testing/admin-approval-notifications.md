# Approval notification verification

Run `npx playwright test tests/new-pkgcontroller.spec.ts --project=chromium --reporter=line` against the configured isolated test database. The suite preserves records and checks request replay deduplication, pending sidebar badges, approval notifications, decision replay deduplication and cancellation messages.

Manual product checks: approve and reject a company-owned B2B/local listing and verify active company members see the linked decision in their bell; repeat the same status and confirm no additional alert. For a user-owned listing without a company, verify the posting user receives the alert. Confirm unrelated users cannot read these notifications.

The Package Manager E2E suite also checks that requesting two packages creates two header notifications, even when the request is retried concurrently, and that both alerts render when the header bell opens. Check card checkout starts and legacy company requests manually; resumed checkout must not send another alert.

Recovery regression: create a pending package request before assigning the test account its admin role, load `/api/notifications`, and assert the recovered entry is present and unread. Mark it read and reload twice; its ID and read timestamp must stay unchanged, and no duplicate should appear. Verify an ordinary user cannot see another user's pending request. Unit tests cover stable identities, recipient/source separation, timestamp preservation and checkout wording.
