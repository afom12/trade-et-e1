# Seller lock (company suspension) — schema

Added 2026-10-29. Migration `20261029120000_add_company_suspension`.

## Model change (`Company`, additive)

| Column | Type | Meaning |
| --- | --- | --- |
| `suspendedAt` | `TIMESTAMP(3)` null | When an admin locked the company |
| `suspendedById` | `TEXT` null | Admin user id who locked it |
| `suspensionReason` | `VARCHAR(500)` null | Reason shown to the seller |

The existing `CompanyStatus.SUSPENDED` value (previously unused) marks a locked
company. On unlock the three columns are cleared and `status` is restored from
the verification status (`companyStatusForVerification` in `lib/company-lock.ts`).

## Data impact

- Three nullable columns, no default to backfill. No existing row changes; no
  table, column or row is removed. Existing companies read as not locked.
- Deploy order: apply the migration before deploying code that reads these
  columns (Prisma selects every scalar field, so code without the columns fails).

## Rules

- A lock always wins: verification decisions and document re-submission store
  `nextCompanyStatus(...)`, which keeps `SUSPENDED` while `suspendedAt` is set.
- Public listing queries add `SELLER_NOT_LOCKED`
  (`NOT company is { status: SUSPENDED }`); listings with no company stay visible.
- Supplier directories already list only `VERIFIED` companies.
- Lock/unlock history for admins: an admin notification per change (kept after
  unlock). The lock columns hold only the current lock.

ERD: `Company 1 ── 0..1 lock (suspendedAt, suspendedById, suspensionReason)` on
the same row; no new table or relation.
