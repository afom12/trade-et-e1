# Bank Transfer & Proforma Invoice API

Enterprise intake for purchases paid by domestic bank wire. It is used when a
purchase exceeds the Chapa single-transaction cap (10,000,000 ETB) or the buyer
prefers a wire to card. It reuses the existing manual-payment approval flow: no
new tables, and an admin still confirms the payment.

## `POST /api/payments/bank-transfer`

Auth: signed-in user who is an ACTIVE `OWNER` or `ADMIN` of `companyId`.
Rate limit: 10 requests per user per hour (`429` with `Retry-After`).

Request (zod, strict):

| Field | Type | Notes |
| --- | --- | --- |
| `companyId` | string | Billed company. |
| `packageId` | string | Legacy `ServicePackage` (SELLER) id or `NewPkgPlan` id. |
| `requestKey` | uuid, optional | Idempotency key for the underlying Package Manager request. |
| `purchaseOrder` | string ≤ 64, optional | Printed on the invoice and sales email. |

Behavior:

1. Resolves the package the same way Chapa checkout does: legacy seller
   package first, then the Package Manager plan. Free plans are rejected (`400`).
2. If the company already has a PENDING, unpaid manual request for that
   package, returns its proforma (`200`, `created: false`). No duplicate is filed
   and no email is sent.
3. Otherwise it files the normal pending request:
   - Package Manager plan: `createNewPkgRequest` (shared with
     `POST /api/new-pkgcontroller/requests`) creates a `MANUAL` `NewPkgSubscription`.
     In the same transaction it records a `NewPkgEvent` with `action: "PROFORMA_ISSUED"`
     and `eventType: "BANK_TRANSFER_PROFORMA_ISSUED"`. The event's metadata holds
     `proformaNumber`, `purchaseOrder`, and the `amountEtb`/`exchangeRate` captured
     at issue time for USD plans.
   - Legacy package: `createLegacyPackageRequest` (shared with
     `POST /api/company/packages/request`) creates a PENDING `UserSubscription`.
   - The admin alert reads "bank transfer proforma issued, awaiting wire".
4. Emails the requester the invoice, and emails `SALES_DESK_EMAIL` when it is
   configured. Both are fire-and-forget.

Response `201` (new) / `200` (existing):

```json
{
  "created": true,
  "invoiceUrl": "/packages/proforma/<subscriptionId>",
  "proforma": {
    "number": "PF-20261021-AB12CD34",
    "subscriptionId": "…",
    "source": "manager",
    "status": "PENDING",
    "issuedAt": "2026-10-21T09:00:00.000Z",
    "validUntil": "2026-10-28T09:00:00.000Z",
    "purchaseOrder": "PO-2026-0142",
    "seller": { "legalName": "TradeEthiopia", "tin": null },
    "billTo": { "legalName": "…", "tin": "…", "address": "…", "email": "…", "phone": "…" },
    "item": { "name": "…", "description": "…", "quantity": 1, "unitPrice": 11111111, "currency": "USD" },
    "total": { "amount": 11111111, "currency": "USD" },
    "etbEquivalent": { "amount": 1388888875, "exchangeRate": 125 },
    "payment": { "reference": "PF-20261021-AB12CD34", "accounts": [ … ], "salesEmail": null, "salesPhone": "9665" }
  }
}
```

Errors: `400` validation or free plan · `403` not owner/admin · `404` package
unavailable · `409` an overlapping request (for example an unpaid card checkout)
is pending · `429` rate limited · `500` unexpected.

## Printable invoice page

`GET /packages/proforma/[subscriptionId]` (server page, `noindex`). Any ACTIVE
member of the billed company can view it; other users get `404`. It shows the
invoice, the configured receiving accounts with copy buttons, the payment reason,
and the three payment steps. "Print or save as PDF" prints only the invoice sheet.

The proforma number is derived as `PF-<issue date>-<last 8 chars of subscription id>`.
For Package Manager plans the stored event number and exchange rate win, so a
later rate change does not alter an issued invoice.

## Confirmation

Unchanged. An admin records the bank reference and paid amount on the pending
request: Package Manager → Requests for plans, admin packages for legacy
packages. That activates the package and sends the existing approval email.
