# Tower enquiry table recovery

The admin queue runtime error was caused by an absent `tower_investor_enquiries` table. An older cached development Prisma client could also lack its model delegate; the cache schema version now includes Tower enquiries.

On 10 November 2026 the Tower-only migration SQL was reviewed: one CREATE TYPE, one CREATE TABLE and four CREATE INDEX statements; no existing data is modified. Prisma migrate status failed with a schema-engine error, while a direct PostgreSQL inspection succeeded and showed unrelated pending migrations. The Tower migration was applied independently through DIRECT_URL in one transaction together with its SHA-256 checksum and completion record in `_prisma_migrations`. Unrelated pending migrations were left untouched.

Verify with a read-only count of `tower_investor_enquiries` and an authenticated visit to `/dashboard/tower-investors`. Queue failures now return JSON 503 and display a retryable inline error. Never reset the database to repair this feature.

## Email notification configuration

Every accepted enquiry attempts two awaited emails: a management notification and an investor acknowledgement. Management recipient precedence is `TOWER_INVESTMENT_ADMIN_EMAIL`, `ADMIN_EMAIL`, `SMTP_USER`, then the legacy `GMAIL` mailbox. This lets the existing Gmail/App Password configuration receive Tower notifications without duplicating credentials. Delivery timestamps and failures are recorded on the enquiry; a delivery failure never discards the saved investor lead.

## Local development server lock

Only one `next dev` process may use the project's `.next/dev/lock`. Stop an existing development or Playwright web server before starting another instance. Run the project through `npm run dev`; a global `next` command is neither installed nor required.
