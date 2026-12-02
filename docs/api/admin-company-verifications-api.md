# Admin Company Verifications API

## Update Company Verification Status

- Method: `PATCH`
- Endpoint: `/api/admin/companies/:companyId/verification-status`
- Auth: Required (admin user session)

### Request Body

```json
{
  "status": "IN_REVIEW",
  "rejectionReason": "Optional reason when status is REJECTED"
}
```

### Response

- `200`: `{ "success": true }`
- `400`: `{ "error": "validation message" }`
- `401`: `{ "error": "Unauthorized" }`
- `403`: `{ "error": "Forbidden" }`
- `404`: `{ "error": "Company not found." }`
- `409`: `{ "error": "All documents must have a PASS verification check before approval." }`
- `500`: `{ "error": "Failed to update verification status." }`

### Data Effects

- Upserts `CompanyVerification` for the target company and records reviewer metadata.
- Persists `VerificationDecision` entries for terminal manual decisions:
  - `APPROVED` -> `MANUAL_APPROVED`
  - `REJECTED` -> `MANUAL_REJECTED`
  - `ESCALATED` -> `MANUAL_ESCALATED`
- Writes document-level `VerificationCheck` entries (`MANUAL_REVIEW_STATUS`) for company documents during review updates.
- Approval guard:
  - company approval is blocked unless every company document has a latest `VerificationCheck` result of `PASS`.
- Syncs `Company.status` from verification state:
  - `APPROVED` -> `VERIFIED`
  - `REJECTED` -> `REJECTED`
  - `IN_REVIEW` / `ESCALATED` -> `PENDING_VERIFICATION`
  - `NOT_SUBMITTED` -> `DRAFT`

## Create Document Verification Check (Manual Review)

- Method: `POST`
- Endpoint: `/api/admin/company-documents/:documentId/verification-check`
- Auth: Required (admin user session)

### Request Body

```json
{
  "result": "WARNING",
  "score": 8.5,
  "details": "Optional reviewer notes"
}
```

### Response

- `201`: `{ "success": true, "checkId": "..." }`
- `400`: `{ "error": "validation message" }`
- `401`: `{ "error": "Unauthorized" }`
- `403`: `{ "error": "Forbidden" }`
- `404`: `{ "error": "Document not found." }`
- `500`: `{ "error": "Failed to create verification check." }`

### Data Effects

- Creates a `VerificationCheck` row for the selected `CompanyDocument` with:
  - `checkName = "MANUAL_DOCUMENT_REVIEW"`
  - reviewer-provided `result`, optional `details`
  - score entered in range `1-10`, normalized and stored as `0-1` (`score / 10`)

## Lock / unlock a seller (added 2026-10-29)

`POST /api/admin/companies/{companyId}/lock` — admin only. Body `{ "reason": string }`
(5–500 characters, shown to the seller). Sets `status` to `SUSPENDED`, records
`suspendedAt`, `suspendedById`, `suspensionReason`, notifies company members
(in-app and an email to the company address) and admins, and refreshes public
listing caches. Unlock sends the matching "active again" notification and email.

`DELETE /api/admin/companies/{companyId}/lock` — admin only. Clears the lock and
restores `status` from the verification status.

| Status | Meaning |
| --- | --- |
| `200` | Done |
| `400` | Missing or invalid reason |
| `401` / `403` | Not signed in / not an admin |
| `404` | Company not found |
| `409` | Already locked / not locked |

While locked:

- public listings, product pages and the public company profile hide the seller
  (`GET /api/company/{id}` returns `404` with `code: "SELLER_LOCKED"` to non-admins);
- `POST /api/company/b2b-products`, `POST /api/company/local-products` and
  `POST /api/marketplace/local/post` return `403 SELLER_LOCKED` (admins exempt);
- `POST /api/leads` to the seller and `POST /api/leads/{id}/replies` from either
  side return `403 SELLER_LOCKED` (admins exempt); threads stay readable.

`PATCH .../verification-status` keeps a locked company `SUSPENDED` whatever the
decision, and `PUT /api/admin/companies/{id}` refuses a status change while locked
(`409`, use unlock). The `REJECTED` decision is labelled **Ask for changes** in the
admin UI: it never stops a seller from working.

The decision rules live in `applyVerificationDecision`
(`lib/company-verification-decision.ts`), shared by the single-company endpoint
and the bulk endpoint below.

## Bulk actions (added 2026-11-16)

`POST /api/admin/companies/bulk` — admin only. Validated by
`bulkCompanyActionSchema` (`lib/validation/admin-company-bulk.ts`).

```json
{ "action": "APPROVED", "companyIds": ["cm1…", "cm2…"], "reason": "optional" }
```

| Field | Rule |
| --- | --- |
| `action` | `IN_REVIEW`, `ESCALATED`, `APPROVED`, `REJECTED`, `LOCK` or `UNLOCK` |
| `companyIds` | 1–50 distinct ids |
| `reason` | Required (≥ 5 characters, ≤ 500) for `REJECTED` and `LOCK`; shown to every affected company |

Each company is processed on its own with exactly the single-company rules:
approval still needs every document's latest check to be `PASS`; lock/unlock
use `lockCompany` / `unlockCompany`. One refusal never blocks or rolls back the
others. Response `200`:

```json
{
  "success": true,
  "action": "APPROVED",
  "succeeded": 1,
  "failed": 1,
  "results": [
    { "companyId": "cm1…", "name": "Abebe Coffee", "ok": true, "message": "Done" },
    { "companyId": "cm2…", "name": "Sara Spices", "ok": false, "message": "All documents must have a PASS verification check before approval." }
  ]
}
```

`400` invalid body · `401` / `403` not signed in / not an admin. There is no
bulk delete.

## Companies are not deleted (changed 2026-11-16)

`DELETE /api/admin/companies/{companyId}` no longer deletes. It returns `409`
with `code: "COMPANY_DELETE_DISABLED"` (`404` if the company does not exist).
Deleting a company erased its members, documents, verification history and
reviews and orphaned its products, packages and payments, which the project's
data rules forbid. Lock the seller instead; it is reversible and keeps every
record. The Suppliers page's former Delete button is now **Lock seller** /
**Unlock seller**. Data impact: none (no schema change; nothing is removed).

