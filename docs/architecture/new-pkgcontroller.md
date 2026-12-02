# New pkgcontroller data and rollout

`NewPkgPlan` stores a catalog offer for one billing term, the marketplace set, service codes and product allowance. `NewPkgSubscription` holds the immutable request snapshot, customer/company references, review status, activation window, payment data, and request idempotency key. `NewPkgEvent` records request/review/replacement events with actor and UTC timestamp.

Marketplace identity is code-owned and static: Local Shop, Local B2B, Africa B2B, Global Market, and International B2B. `NewPkgMarketplace` rows are retained for backward compatibility and historical relationships, but runtime catalog rendering and validation no longer depend on creating or modifying those rows.

Migration `20261001130000_add_global_market_to_bundle_plans` appends `GLOBAL_MARKET` to existing Free and All Access marketplace arrays only when missing. It updates coverage in place and does not delete or overwrite plans, subscriptions, payments, or events.

Migration `20261001150000_normalize_global_market_plan_coverage` replaces the legacy `global` marketplace array value with canonical `GLOBAL_MARKET`. It preserves every package, slug, price, subscription, payment, and event while making legacy Global packages visible in the static Global Market card.

```mermaid
erDiagram
  User ||--o{ NewPkgSubscription : requests
  Company ||--o{ NewPkgSubscription : owns
  NewPkgPlan ||--o{ NewPkgSubscription : snapshots
  NewPkgSubscription ||--o{ NewPkgEvent : audits
  NewPkgSubscription ||--o{ NewPkgReminderDelivery : reminds
```

Migration `20260923120000_new_pkgcontroller` creates three new tables, six indexes and four restrictive foreign keys. Existing tables, columns, subscriptions and data remain intact. No existing rows are rewritten or removed. New foreign keys use `ON DELETE RESTRICT` to preserve subscription/audit history. Relations added to User/Company are Prisma back-relations, not new columns in existing tables. Public catalog reads do not seed data; the explicit admin seed action inserts at most 16 missing rows and never overwrites edits.

The migration SQL was inspected: only CREATE TABLE, CREATE INDEX and additive ALTER TABLE ADD CONSTRAINT statements. It has not been deployed. Apply against an approved direct database connection after reviewing every pending migration, then restart/regenerate the application client. The Prisma development-client version marker was bumped.

Catalog mutations, requests and approvals share a PostgreSQL transaction advisory lock (`new-pkgcontroller`) across server instances. This deliberately serializes infrequent administrative/commercial writes so request snapshots, idempotency checks, payment uniqueness and replacements cannot race. Higher-volume deployments can later partition the lock while preserving lock ordering. Analytics uses a repeatable-read transaction for consistent aggregates and ledger pages.

Activation is strictly `ACTIVE`, start at or before now, and no end or end after now. Pending/rejected/cancelled/expired rows grant no new-controller services. Terms use UTC calendar months; Free has no end date. Editing or archiving a plan does not rewrite snapshots or remove paid access. Explicit cancellation handles revocation.

The pricing image does not specify numeric RFQ or featured-product quotas, refund rules, discount approval, or renewal proration. These are not invented. Product allowances are represented once per subscription and shared for bundles. Services such as business verification and dedicated support represent eligibility, not completion of real-world work.

The new tables and routes intentionally coexist with the legacy package backend. Legacy payments and revenue are not imported into these reports. The `/dashboard/package-manager` admin page uses these endpoints through components in `features/package-manager`, under the existing admin-protected dashboard layout. No legacy resource gate, payment gateway, or underlying service execution was changed. Use the new access helper when integrating marketplace resource operations; shared listing-limit enforcement must be added at those mutation boundaries, not in a client-side check.


Published inclusions are defined in lib/new-pkgcontroller/package-features.ts as ordered image labels mapped to existing service codes. Local B2B and Local Shop no longer inherit unrelated Free bullets. Africa inherits Local B2B services where applicable; International inherits Africa; All Access includes the listed local and international bundles. Canonical offer reads and new request snapshots use these definitions, including listing allowances, without rewriting existing subscriptions. Catalog saves persist normalized inclusions. No schema migration or bulk data rewrite is required.

## Payment method columns (2026-10-08)

Migration `20261007120000_new_pkg_subscription_payment_method` adds to `new_pkg_subscriptions`:

- `paymentMethod TEXT NOT NULL DEFAULT 'MANUAL'`: `MANUAL` (local payment confirmed by an admin)
  or `STRIPE` (card checkout confirmed by webhook).
- `checkoutSessionId TEXT NULL` with unique index `new_pkg_subscriptions_checkoutSessionId_key`.

Data impact: additive only. SQL inspected: two `ADD COLUMN` statements and one `CREATE UNIQUE INDEX`;
no drops, rewrites or deletes. Existing rows receive `MANUAL`, matching how every pre-existing
subscription was activated; `checkoutSessionId` is null for them, so the unique index cannot
conflict. `npm run db:migrations:check` passes. Apply with `prisma migrate deploy` against
`DIRECT_URL`, then restart so the regenerated client is loaded.

Approval logic lives in `lib/new-pkgcontroller/activation.ts` (`activatePendingSubscription`,
`replaceableSubscriptions`) and is shared by admin approval and Stripe fulfilment
(`lib/new-pkgcontroller/stripe-checkout.ts`). Both run inside `withCompanyLock` with a row lock.
`replaceableSubscriptions` returns only overlapping Free subscriptions: paid subscriptions stack
and `resolveNewPkgTrackAccess` / `getNewPkgAccess` sum their `maxListings`. No schema change.

Update (2026-10-08): `checkoutSessionId` is a non-unique index
(`new_pkg_subscriptions_checkoutSessionId_idx`) because one Stripe session can pay several packages.
The migration had not been applied anywhere when this changed. Still additive only.

## Payment soft delete (2026-10-08)

Migration `20261008120000_new_pkg_payment_void` adds nullable `paymentVoidedAt TIMESTAMP(3)`,
`paymentVoidedBy TEXT` and `paymentVoidReason TEXT` to `new_pkg_subscriptions`. Data impact: additive
only; SQL inspected (three `ADD COLUMN`, no drops or deletes); existing rows get NULL (not deleted).
Revenue queries filter `paymentVoidedAt IS NULL`. Apply with `prisma migrate deploy` via `DIRECT_URL`.
# Package payment currency snapshots

Paid package subscriptions separate catalog terms from settlement terms. `catalogPrice` and
`catalogCurrency` preserve the administrator-defined offer. `price` and `currency` contain the
provider amount (USD for Stripe, ETB for Chapa), and `exchangeRate` is the ETB-per-USD rate used for
conversion. Historical rows keep the new fields null and retain their existing interpretation.

Migration `20261021150000_add_package_payment_currency_snapshot` is additive: it adds three nullable
columns and does not rewrite, remove, or reinterpret existing subscription or payment records.

## Expiry reminder deliveries (2026-10-28)

Migration `20261028090000_add_new_pkg_reminder_deliveries` creates
`new_pkg_reminder_deliveries` (`id`, `subscriptionId`, `milestoneDays`,
`sentAt`) with a unique index on (`subscriptionId`, `milestoneDays`), an index on
`sentAt`, and a foreign key to `new_pkg_subscriptions` with `ON DELETE RESTRICT`.

It mirrors the legacy `subscription_reminder_deliveries` table, whose foreign key
can only reference `user_subscriptions`. One row records that the 30-, 7-, 1- or
0-day expiry reminder was sent for a Package Manager subscription; the unique
index stops repeated or concurrent cron runs from sending it twice.

Data impact: none. SQL inspected: `CREATE TABLE`, `CREATE INDEX` and one
`ADD CONSTRAINT` only; no existing table, column or row is changed or removed.
The table starts empty. Applied to the development branch with
`npm run db:migrate:dev-branch` and to the E2E database with
`npm run db:test:push`; production still needs `prisma migrate deploy` with
`DIRECT_URL` before the reminder schedule runs there.
