# Aviation & Aircraft Hub API

## Public: submit an enquiry
- **Route:** `POST /api/aviation/enquiries`
- **Auth:** none (public form)
- **Body:** `multipart/form-data`
- **Rate limit:** 5 accepted-for-processing submissions per 10 minutes per IP
  (`consumeApiRateLimit`, namespace `aviation-enquiry`)

| Field | Required | Notes |
| --- | --- | --- |
| `requestType` | yes | `requirement` \| `listing` \| `enquiry` |
| `nameCompany` | yes | 2–200 chars |
| `country` | yes | 2–100 chars, free text |
| `email` | yes | valid email |
| `phone` | yes | international format, 7–20 chars |
| `aircraftOrService` | yes | 2–300 chars |
| `dealType` | yes | `Sale` \| `Lease` \| `ACMI` \| `Charter` |
| `budgetRange` | no | `Under $1M`, `$1M–$5M`, `$5M–$20M`, `$20M+`, `Prefer not to say` |
| `requiredDate` | no | `YYYY-MM-DD` |
| `message` | no | up to 5000 chars |
| `listingId` | no | linked only if the listing exists |
| `documents` | no | repeatable; up to 5 files; PDF/JPEG/PNG; ≤10 MB each; declared type must match file bytes |
| `website` | — | honeypot; must be empty |

Files are stored in the Appwrite bucket (`lib/storage/appwrite-upload.ts`),
and their URLs and original names are saved on the submission.

**Responses**
- `201 { success, submissionId, message }`: stored as `PENDING`.
- `201 { success, message }` with nothing stored: honeypot was filled.
- `400 { error }`: validation or file error (first issue only).
- `429 { error }` with a `Retry-After` header.
- `502 { error }`: document storage failed; nothing is stored.
- `500 { error }`.

Admin email goes to `AVIATION_ADMIN_EMAIL` (falling back to `ADMIN_EMAIL`,
then the SMTP sender). Email failure does not fail the request; it is recorded
in `emailDeliveryError` and the submission still appears in the admin
dashboard.

## Admin (all require an admin session; `401`/`403` otherwise)

### `GET /api/admin/aviation/submissions?status=PENDING|APPROVED|REJECTED|CLOSED`
Returns `{ submissions, counts }` (latest 200). Each submission includes
`listing` (the listing it enquires about) and `publishedListing` (the listing
created from it).

### `PATCH /api/admin/aviation/submissions/:submissionId`
Body `{ status?, adminNotes? }`. Setting `status` records `reviewedAt` and
`reviewedById`.

### `GET /api/admin/aviation/listings`
Returns `{ listings }` (latest 200, any status), including the source
submission's private contact and an enquiry count.

### `POST /api/admin/aviation/listings`
Body `{ title, category, country, dealType, priceLabel?, imageUrl?, summary?, status? = "APPROVED", sourceSubmissionId? }`.
- `category`: one of the 8 category slugs.
- `country`: must be one of the canonical names in `AVIATION_COUNTRIES` (the full world list).
- `dealType`: Sale, Lease, ACMI, Charter, Service or Partnership.
- `imageUrl`: `https://…` or `/images/…`.

With `sourceSubmissionId`, the listing creation and the submission's approval
run in one transaction. Returns `409` if that submission already has a
listing.

### `PATCH /api/admin/aviation/listings/:listingId`
Partial update of any listing field or `status`
(`PENDING | APPROVED | REJECTED | ARCHIVED`). Omitted fields are left
unchanged; an empty string clears `priceLabel`, `imageUrl` or `summary`.
There is no delete endpoint by design.
