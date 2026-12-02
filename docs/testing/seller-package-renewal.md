# Seller package renewal verification

Run `npx playwright test tests/seller-package-renewal.spec.ts --project=chromium` against a validated isolated test database. The fixture preserves all records and simulates expiry by updating only the newly created subscriptions' end dates.

The flow verifies that Post Product without `?tab=` shows the marketplace chooser before any form and that choosing Local B2B Wholesale opens it. It then checks that the **My packages** panel shows the second package awaiting payment, that the used-up first package replaces the form with the limit notice, and that the panel's Local B2B cap reaches 2 after approval. After that it covers pending denial, initial approval and posting, full-capacity denial, repeat approval and stacked capacity, expiry denial and renewal guidance, renewed capacity with existing products preserved, and additional purchases restoring posting capacity.

For manual UAT also keep the Packages page open while an admin approves a local payment: its status should update within 15 seconds. Return to Post Product to see the added slots. Confirm a card purchase activates after Stripe payment and an overlapping pending request does not cause a duplicate purchase.
