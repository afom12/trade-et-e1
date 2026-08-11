# Onboarding API

## Create Company Profile

- Method: `POST`
- Endpoint: `/api/onboarding/company`
- Auth: Required (active user session)

### Request Body

```json
{
  "businessTrack": "local_ecommerce | international_b2b | global",
  "legalName": "string",
  "displayName": "string",
  "registrationNo": "string (optional)",
  "tinNumber": "string (optional)",
  "countryCode": "ET",
  "region": "string",
  "city": "string",
  "addressLine1": "string",
  "addressLine2": "string (optional)",
  "phone": "string",
  "email": "string",
  "website": "https://example.com (optional)",
  "submitForVerification": true,
  "applyTrustBadge": false
}
```

### Response

- `201`: `{ "companyId": "..." }`
- `400`: `{ "error": "validation message" }`
- `401`: `{ "error": "Unauthorized" }`
- `409`: a company already uses the submitted TIN or registration number
- `500`: `{ "error": "Failed to create company onboarding profile." }`
- `503`: session/database connectivity was temporarily unavailable; the request
  is safe to retry because no partial company profile is persisted

## Data Effects

- Atomically creates one `Company` and one active `CompanyMember` record with
  `OWNER` role for the authenticated user. Neither record is persisted if the
  operation fails.
- Trims submitted text, uppercases the country code, lowercases the email, and
  stores blank optional identifiers as `null` so multiple companies without a
  TIN or registration number do not conflict.
- Persists `businessTrack` on the created `Company`:
  - `local_ecommerce`
  - `international_b2b`
  - `global`
- Creates the company as `DRAFT`. The JSON flag does not mark an unpersisted
  document set as submitted.

## Verification Document Flow

1. Authenticated `POST /api/upload` stores each selected file with
   `purpose=document`.
2. `POST /api/company/documents` records the stored reference against the Draft
   company.
3. `PATCH /api/company/documents` with `{ "companyId": "...", "action": "submit" }`
   verifies that a Trade License and TIN Certificate both exist.
4. Final submission transactionally writes `Company.status =
   PENDING_VERIFICATION` and `CompanyVerification.status = IN_REVIEW`.

Interrupted uploads leave a recoverable Draft. Uploads accept PDF, JPEG, PNG, or
WebP up to 10 MB. Storage failures return an error and never substitute a
placeholder file.
