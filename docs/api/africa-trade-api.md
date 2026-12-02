# Africa Trade API

See `docs/architecture/africa-trade-module.md` for the module design.

## `POST /api/africa-trade/inquiries`

Buyer inquiry about one listing. Requires a signed-in user. Body ≤ 16 KB.

```json
{
  "listingId": "ck…",
  "listingSource": "catalog" | "seller",
  "quantity": 1500,
  "unit": "kg",
  "message": "Please quote CIF Lagos…",
  "phone": "+234 803 123 4567",
  "incoterm": "CIF",              // optional, Incoterms 2020
  "destinationCountry": "NG",     // optional, ISO alpha-2
  "requesterCompanyId": "co_…"    // optional, must be a company the user is an ACTIVE member of
}
```

The supplier is resolved from the listing on the server; no supplier or price is accepted from the client.
Stored through the shared lead service with `marketplace = "AFRICA_TRADE"`, `track = international_b2b`.

| Status | Body |
| --- | --- |
| 201 | `{ success, leadId, reusedConversation, delivery: { channel: "SUPPLIER_INBOX", supplierName } \| { channel: "TRADE_DESK" }, conversationUrl }` |
| 400 | `{ error, field }` validation; `{ code: "OWN_LISTING" }` |
| 401 | `{ code: "AUTH_REQUIRED" }` |
| 403 | `{ code: "NOT_COMPANY_MEMBER" }` or seller locked |
| 404 | `{ code: "LISTING_UNAVAILABLE" }` (not approved, archived, demo or locked) |
| 413 | body too large |
| 429 | rate limit (20 leads / 10 min / user, shared with `/api/leads`) |

A repeat inquiry from the same buyer about the same listing while the lead is open updates that lead
(`reusedConversation: true`) instead of creating a duplicate.

## `GET /api/africa-trade/listings/:id/contact?source=catalog|seller`

Viewer-specific contact options. Never cached (`Cache-Control: private, no-store`). Rate limited (120 / 10 min).

```json
{
  "channel": { "kind": "SUPPLIER_INBOX", "supplierName": "…" } | { "kind": "TRADE_DESK" },
  "direct": { "phone": "…", "email": "…", "whatsappUrl": "https://wa.me/…" } | null,
  "canRequestUnlock": true,
  "signedIn": true,
  "supplierCompanyId": "co_…" | null
}
```

`direct` is present only for a viewer holding a `SupplierAccessGrant` for, or a member of, a VERIFIED supplier.
Unlocking uses the existing `POST /api/buyer/suppliers/unlock`.

## `POST /api/leads` (changed)

- Phone: Ethiopian local numbers or any E.164 international number.
- New optional fields: `africaProductId`, `marketplace`, `quantityUnit`, `incoterm`, `destinationCountry`.
- Field length limits (notes ≤ 4000, item ≤ 300, …).
- `requesterCompanyId` now requires active membership (403 `NOT_COMPANY_MEMBER`).
- A client-supplied `targetCompanyId` with no listing must exist (404 `TARGET_NOT_FOUND`).
- Response adds `delivery` (same shape as above).

## `/api/admin/africa-products` (changed)

- GET: non-admins only see public rows; admins see all non-archived rows (`status=ALL`), flagged `isDemo`.
  `status=ARCHIVED` lists archived rows. Database failures return 500 (was an empty 200).
- POST/PATCH: Zod-validated; new trade fields and `companyId`; new rows default to `PENDING`.
- DELETE: archives (`status = ARCHIVED`) instead of deleting.
- The response's `contact` no longer falls back to a placeholder number.

## `GET /api/marketplace/africa/sync` (hardened)

Still public (documented integration). Now applies the public visibility policy (no pending,
archived or locked rows, even by `id`), returns public fields only, and is rate limited (120 / 10 min).
Sample rows are returned with `isSample: true` and an empty `seller`.

## `GET /api/africa-trade/listings`

One page of public listings for the catalogue's "Load more" button. Accepts the catalogue's
filters (`q, category, country, availability, verified, supplier, currency, minPrice, maxPrice,
sort`) plus `page` (1-based). Page size is fixed at 12. Rate limited (240 / 10 min).

```json
{ "listings": [AfricaListingCard], "page": 2, "pageSize": 12, "totalCount": 41, "totalPages": 4 }
```

Pages never overlap. A page past the end returns `listings: []`, not a repeat of the last page.

## `GET /api/africa-trade/search/suggest?q=…&category=…&country=…`

Autocomplete. A `q` shorter than 2 characters returns empty lists. Matching is typo tolerant.
The optional `category` / `country` parameters scope suggestions to the active filters.
Rate limited (300 / 10 min).

```json
{
  "query": "shea buter",
  "products": [{ "id": "…", "title": "Shea Butter", "href": "/marketplace/africa/product/…", "thumb": null, "countryCode": "gh", "categoryLabel": "…", "isSample": false }],
  "phrases": ["Shea Butter", "Organic Shea"],
  "categories": [{ "key": "agriculture", "label": "Agriculture & Agro-commodities", "count": 7 }],
  "suppliers": [{ "id": "…", "name": "…", "verified": true, "count": 2 }],
  "totalMatches": 9
}
```

Only public listings and real supplier companies appear. Sample rows never expose a seller name.

## `POST /api/africa-trade/listings/:id/report`

Signed-in only. Body `{ "source": "catalog" | "seller", "reason", "details"? }`; reasons:
`SCAM_OR_FRAUD`, `MISLEADING_INFORMATION`, `PROHIBITED_ITEM`, `WRONG_PRICE_OR_DETAILS`,
`DUPLICATE_LISTING`, `OTHER` (needs at least 10 characters of details). Responses: `201`
`{ ok, reportId }`; `400` invalid; `401` signed out; `404` listing not public; `409`
`ALREADY_REPORTED`; `429` (20 per day).

## `/api/admin/listing-reports` (admins only)

- `GET ?status=OPEN|ACTION_TAKEN|DISMISSED|ALL` → `{ reports: [...] }` with reason, details,
  reporter, listing and its moderation status.
- `PATCH { id, status: "ACTION_TAKEN" | "DISMISSED", resolutionNote? }` → `200`; `409
  ALREADY_DECIDED` when another admin closed it first.

## Changed behaviour in shared endpoints (P0)

| Endpoint | Change |
| --- | --- |
| `POST /api/leads/:leadId/replies` | Quotation cards checked by author role (`403 QUOTATION_ROLE_NOT_ALLOWED`, `409 QUOTATION_NOT_FOUND`, `400 QUOTATION_INVALID`); `429` above 60 messages per 10 min |
| `POST /api/company/:id/reviews` | `401` when signed out, `403 OWN_COMPANY`, `409 ALREADY_REVIEWED`, `400` for a rating outside 1–5; the stored name is the account name; `429` above 10 per day |
| `POST /api/demands` | `429` above 10 posts per hour |
| `GET /api/admin/leads` | `routing=desk` filter; includes `africaProduct` |
| `GET /api/admin/pending-counts` | adds `deskInquiries` and `reports` |

## Pages

| Route | Notes |
| --- | --- |
| `/marketplace/africa` | Overview: search, categories, countries, latest listings, verified suppliers, open RFQs |
| `/marketplace/africa/products` | Server-rendered catalogue; GET filters `q, category, country, availability, verified, supplier, currency, minPrice, maxPrice, sort (relevance, newest, price_asc, price_desc, name), page (groups loaded), view=list` |
| `/marketplace/africa/compare` | `?items=catalog:id,seller:id` (max 4); public facts only, missing values shown as "Not stated" |
| `/marketplace/africa/product/:id` | Either source; JSON-LD; returns not-found for non-public rows |
| `/marketplace/africa/suppliers` | Verified suppliers with live listings; `?country=` |
| `/marketplace/africa/my-quotes` | Signed-in buyer's Africa inquiries and quotation comparison |
| `/marketplace/africa/sitemap.xml` | Public listings, categories, countries |
