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
