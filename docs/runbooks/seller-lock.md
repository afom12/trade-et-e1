# Runbook: lock or unlock a seller

Sellers work from day one; documents are reviewed afterwards. Use the lightest step
that solves the problem:

| Problem | Action | Effect on the seller |
| --- | --- | --- |
| Document unclear, expired or wrong | Verification → **Ask for changes** with what to fix | Keeps working; sees the reason and re-uploads |
| Fake documents, fraud, serious complaints | **Lock seller** with a reason | Listings hidden, no posting, no messages; nothing deleted |
| Resolved | **Unlock seller** | Everything visible and working again |

## Steps

1. Admin dashboard → Company verifications → open the company.
2. **Seller account** card → write the reason the seller will see → **Lock seller**.
3. To lift it: same card → **Unlock seller**.

The seller sees the reason on every dashboard page with a **Contact support**
(WhatsApp) button, and gets an in-app notification on lock and unlock. Packages keep
running during a lock and are not refunded automatically; extend or refund case by
case. Approving documents does not unlock; only Unlock does.

## Deploying this feature

Apply migration `20261029120000_add_company_suspension` (three nullable columns on
`Company`, additive, no data change) to the target database **before** deploying the
code. For the testing site's development database: `npm run db:migrate:dev-branch`
(with approval). Never run it against production from a local machine.
