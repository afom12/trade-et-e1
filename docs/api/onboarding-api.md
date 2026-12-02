# Onboarding API

## Create Company Profile

- Method: `POST`
- Endpoint: `/api/onboarding/company`

The request includes `onboardingMode` (`local`, `global`, or `combined`) and one to five canonical `selectedMarkets` values. The server persists those selections in `Company.onboardingMarkets`. `local_market` and `local_b2b` require `countryCode: "ET"`; for any other country the request fails validation with `400` (2026-10-26). `region` and `addressLine1` are optional during primary setup; legal name, display name, country, city, phone, and email remain required.
- Auth: Required (active user session)

### Request Body

```json
{
  "businessTrack": "local_ecommerce | international_b2b | global",
  "legalName": "string",
  "displayName": "string",
  "registrationNo": "string (optional)",
  "tinNumber": "string (required, 2+ characters after trimming)",
  "countryCode": "ET",
  "region": "string",
  "city": "string",
  "addressLine1": "string",
  "addressLine2": "string (optional)",
  "phone": "string",
  "email": "string",
  "website": "https://example.com (optional)",
  "submitForVerification": true,
  "applyTrustBadge": false,
  "checkoutSessionId": "cs_test_... (optional, paid seller onboarding checkout)",
  "cartPlanIds": ["catalog-plan-id (optional, up to 10)"]
}
```

`checkoutSessionId` claims a paid card checkout from
[seller-onboarding-checkout-api.md](./seller-onboarding-checkout-api.md). The server verifies with
Stripe that the session is paid and belongs to the user, then activates its packages for the new
company. A paid Chapa checkout (`chapaTransactionReference`) is claimed the same way. Only
**free** plans in `cartPlanIds` that were not paid become `PENDING` requests for admin activation;
unpaid paid plans are ignored, and when two plans overlap the first one is kept.

**Payment required (2026-10-29).** Without a confirmed payment (Stripe or Chapa), the request is
refused unless `cartPlanIds` contains at least one active free plan
(`canCreateSellerAccount` in `lib/seller-onboarding-journey.ts`). No company is created.

### Response

- `201`: `{ "companyId": "...", "packages": { "activated": 1, "pendingReview": 0, "pendingApproval": 1 } }`
- `400`: `{ "error": "validation message" }`. A missing or blank `tinNumber` returns
  `"TIN number is required."` (required since 2026-11-10; companies created earlier may have no TIN).
- `401`: `{ "error": "Unauthorized" }`
- `402` `{ "error": "Pay for your seller package first…", "code": "PAYMENT_REQUIRED" }`: no confirmed
  payment and no active free package
- `402` / `403`: the checkout session is unpaid, or belongs to another user
- `409`: the user already has a seller workspace; the payment was already used; or a company
  already uses the submitted TIN or registration number
- `500`: `{ "error": "Failed to create company onboarding profile." }`
- `503`: session/database connectivity was temporarily unavailable; the request
  is safe to retry because no partial company profile is persisted

## Data Effects

- Atomically creates one `Company` and one active `CompanyMember` record with
  `OWNER` role for the authenticated user, plus any package subscriptions from
  the onboarding cart. Nothing is persisted if the operation fails. Requests
  are serialized per user, and a user who already has an active membership
  gets `409`.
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
