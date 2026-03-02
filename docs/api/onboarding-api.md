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
- `500`: `{ "error": "Failed to create company onboarding profile." }`

## Data Effects

- Creates one `Company` record.
- Creates one `CompanyMember` record with `OWNER` role for the authenticated user.
- Persists `businessTrack` on the created `Company`:
  - `local_ecommerce`
  - `international_b2b`
  - `global`
- Sets `Company.status`:
  - `PENDING_VERIFICATION` when `submitForVerification = true`
  - `DRAFT` otherwise

## Document Upload Note

Onboarding UI includes document upload fields (business license, TIN certificate, supporting documents), but uploaded files are currently **not** sent to this API and are **not** persisted server-side yet.
