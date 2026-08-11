# AGENTS.md

## Project Context
TradeEthiopia is an ecommerce platform with B2C and B2B workflows, supplier verification, payments, escrow, subscriptions, admin operations, and analytics.

## Approved Stack
- Next.js App Router + TypeScript
- Prisma ORM + Neon PostgreSQL
- better-auth + Prisma adapter
- shadcn/ui + Tailwind CSS
- zod + react-hook-form
- Vitest + Playwright

## Database and Environment Rules
- Runtime DB uses pooled URL in `DATABASE_URL`.
- Prisma migrations/CLI use direct DB URL in `DIRECT_URL`.
- Never run Prisma migration commands against pooled-only connections.
- Never execute or author destructive database operations for this project. This includes `DROP`, `TRUNCATE`, destructive `DELETE`, Prisma `migrate reset`, forced schema resets, or migrations that remove tables, columns, or stored records.
- Database and schema changes must be additive and data-preserving. Deprecate old structures in place and migrate data safely instead of deleting them.
- Before applying any database migration, inspect its SQL for destructive statements and record the expected data impact.
- Schema changes must include Prisma migration files and data-impact notes.
- Use transactions for payment/escrow/dispute critical state changes.

## Coding Rules
- Reuse existing architecture and naming patterns.
- Keep changes scoped to the requested task.
- Do not introduce new dependencies unless explicitly approved.
- Keep sensitive logic server-side (auth, payments, escrow, admin actions).
- Enforce server-side validation with zod at all external boundaries.
- Enforce auth + authorization checks on protected routes/actions.
- No secrets in source control.

## Documentation Policy (Required)
- Documentation must be updated in the same task whenever behavior, API, schema, or operational workflows change.
- Documentation content lives under `/docs`.
- `AGENTS.md` holds rules and process only, not long-form specs.
- Minimum docs updates by change type:
  - Feature behavior change: update `/docs/prd/` or relevant feature doc.
  - Schema/data change: update `/docs/architecture/` and ERD notes.
  - API change: update `/docs/api/`.
  - Operational/deploy/incident change: update `/docs/runbooks/`.
  - Test strategy/UAT changes: update `/docs/testing/`.

## Quality Gates (Before Done)
Run and report results for:
- Typecheck
- Lint
- Unit tests
- E2E tests for affected critical flow

## Required Output Format
For each task, provide:
1. Files changed
2. What changed and why
3. Verification commands and results
4. Remaining risks/follow-ups

## Preferred Workflow
1. Read relevant files and summarize approach.
2. Implement in small vertical slices.
3. Add/update tests.
4. Update docs in `/docs`.
5. Run verification checks.
6. Share concise completion report.
