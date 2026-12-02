# Admin supplier profile API

## List companies with profile readiness

`GET /api/admin/companies` (platform admin) returns each company with a
`readiness` object (since 2026-11-16):

```json
{
  "readiness": {
    "percent": 45,
    "publicReady": false,
    "missingRequired": ["Company logo", "At least one approved product"]
  }
}
```

`percent` and `publicReady` follow `lib/company-readiness.ts`. The response also
includes `logoUrl`. Other fields are unchanged.

## Create a company

`POST /api/admin/companies` is unchanged. The admin UI now calls it from the
three-step wizard at `/dashboard/suppliers/new` and then opens the company's
setup journey at `/dashboard/suppliers/{companyId}?step=brand`. The `step`
query parameter accepts `brand`, `media`, `operations`, `export`,
`credibility`, `contact`, `owner`, `products` or `verification`.

## Profile updates

`PATCH /api/company/profile` accepts the existing validated company-profile
payload. An active company manager may update their own company. An authenticated
platform admin may update any company through the same validation boundary; this
is admin authorization, not a supplier impersonation session. Verified legal
identity fields remain locked for company members but may be corrected by an
admin.

**Business country (2026-10-26).** The payload may include `countryCode` (ISO
3166-1 alpha-2, case-insensitive). It decides the company's marketplaces and
payment methods (`docs/prd/feature-package-purchase-policy.md`), so a change
(`lib/company-country-change.ts`), checked and saved under the company lock:

- `400` for a code that is not a known country;
- `403` unless the member is the company `OWNER` or `ADMIN` (platform admins may);
- `409` once verification is `APPROVED` (platform admins may still correct it);
- `409` when leaving Ethiopia while the company still holds or awaits a Local
  Shop / Local B2B package (new or legacy catalog), or has an open Chapa or
  bank-transfer payment. The message names the package or payment.

Sending the current country is a no-op. The seller edits it in **Company
Profile → Contact & Address → Business Country**.

## Assign an owner

`POST /api/admin/companies/{companyId}/owner` accepts `email`, optional `name`,
`createAccount`, and `sendAccessLink`. For an existing TradeEthiopia account,
the operation makes that account an active `OWNER` member of the company and
assigns the `SUPPLIER` role.

When `createAccount=true` and the email is not registered, the server creates a
standard user account with an unexposed cryptographically random credential,
assigns company ownership, and sends the owner Better Auth's one-time password
setup/reset link. The link uses the configured one-hour expiry. Administrators
never receive, display, or share the generated credential. Repeating the
existing-account action with `sendAccessLink=true` can resend a setup link.

Responses are `400` for invalid email, `401/403` for authorization failure,
`404` when the company or requested existing account is missing, and `200` on
success. The response reports `accountCreated` and `accessLinkSent` separately
so an SMTP problem never masquerades as a failed ownership assignment.

## Generated public profile copy

`GET /api/company/{id}` supplies a factual fallback tagline or description when
either field is empty. Copy is derived only from company name, business track,
stored location, verification state, and approved-listing count. The response
sets `profileGenerated=true`, allowing the UI to label the summary. Stored
company-authored content always takes precedence.

## Post a product for a managed company

An authenticated platform admin can open
`/dashboard/suppliers/{companyId}/products/new` from the supplier management
page. The page reuses the normal company listing wizard and submits to the
company B2B or Local product endpoint according to the company business track.

The API permits an administrator to act for the explicitly selected company
without creating a fake membership or impersonated login. The resulting
product stores that company ID, remains attributable to the authenticated
admin user, and enters `PENDING` moderation. The company's active package,
product-posting feature, marketplace visibility, and listing allowance are
still enforced.
