# API Specification: Service Packages & Lead Capture

## Authenticated Lead API

### `POST /api/leads`
Submit a new lead capture or product inquiry request.

Lead and product inquiry submissions require a registered, signed-in account.
They do not require a paid package. An unauthenticated request returns HTTP 401
with code `AUTH_REQUIRED` and no lead is created. The authenticated account ID,
name, and email are authoritative; client-supplied name/email values cannot be
used to impersonate another buyer.

The endpoint applies a durable ten-minute rate limit of twenty submissions per
authenticated account. A rejected request returns `429` with a `Retry-After`
header.

When the lead routes to a company (via the listing it targets), it also
decrements that company's `UserSubscription.requestsRemaining` for its
matching `SELLER` package — an atomic, floor-at-zero best-effort update that
never blocks lead creation or delivery. This is metering only; the actual
access cutoff is the `leadAccess` gate on `GET /api/company/leads` below.

**Payload:**
```json
{
  "name": "Abebe Bikila",
  "phone": "+251911223344",
  "email": "abebe@example.com",
  "itemRequested": "50 Units Solar Generators",
  "requestedAmount": "50 Units",
  "notes": "Urgent delivery to Addis Ababa",
  "source": "PRODUCT_INQUIRY"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Thank you! Your request has been received. Our team will contact you shortly.",
  "lead": {
    "id": "lead_12345",
    "name": "Abebe Bikila",
    "phone": "+251911223344",
    "itemRequested": "50 Units Solar Generators",
    "requestedAmount": "50 Units",
    "status": "NEW"
  }
}
```

---

## Service Packages API

### `GET /api/packages`
Fetch all active service packages and current user subscription status.

- The server resolves `catalogContext.audience` from authenticated workspace
  access. Buyer-only accounts always receive `BUYER`; seller-only accounts
  always receive `SELLER`.
- Multi-role accounts may request `audience=BUYER|SELLER`, allowing the active
  dashboard or marketplace entry point to preserve its workspace context.
- `track=LOCAL_B2B|INTERNATIONAL_B2B` scopes the resolved audience to the
  marketplace currently being viewed.
- `currentSubscription` is account-scoped only for `audience=BUYER` and may be
  `ACTIVE` or `PENDING`.
- Seller subscription state is deliberately not inferred at account level
  because one account may manage several companies. Use the checkout-context
  response for company-scoped seller state.

The response includes:

```json
{
  "catalogContext": {
    "audience": "BUYER",
    "track": "INTERNATIONAL_B2B",
    "hasBuyerWorkspace": true,
    "hasSellerWorkspace": false
  }
}
```

### `GET /api/packages/me`
Fetches up to 20 of the signed-in user's most recent package records for account
navigation, checkout activation polling, and buyer payment/subscription
management. History includes active, pending, expired, and cancelled records.

**Response:**
```json
{
  "plan": {
    "status": "ACTIVE",
    "package": {
      "name": "Sourcing Growth",
      "audience": "BUYER",
      "track": "INTERNATIONAL_B2B"
    },
    "company": null
  },
  "subscriptionsCount": 1
}
```

Each `subscriptions` item also includes `startDate`, `endDate`,
`requestsRemaining`, `createdAt`, package `amount` and `currency`, and a safe
`paymentMethod` classification (`CARD` or `SALES_ASSISTED`). Raw payment
references are never returned. If the user has no active, unexpired or pending
package, `plan` is `null`; historical records can still be present in
`subscriptions`.

### `POST /api/packages`
Retired direct package subscription endpoint.

**Response:** `410 Gone`. Use Stripe checkout or the sales-assisted package request APIs below.

### `POST /api/packages/stripe`
Creates a Stripe Checkout Session for a service package purchase. The Stripe webhook activates the `UserSubscription` after payment succeeds.

**Payload:**
```json
{
  "packageId": "pkg_silver_b2b",
  "companyId": "company_123"
}
```

- `companyId` is required for seller/company packages and must belong to a company where the signed-in user is an owner or admin.
- Buyer sourcing packages omit `companyId` and activate against the signed-in user.
- Requires `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SIGNING_SECRET`.
- The endpoint always creates hosted Stripe Checkout; missing Stripe configuration is an error and never activates a subscription directly.
- Another checkout is rejected only while an `ACTIVE` subscription for the same service track has `endDate >= now`. Once expired, the customer may purchase again.

### `GET /api/packages/checkout-context?track=<track>`

Protected pre-check used by the public seller package catalog before calling Stripe.

- Accepts `LOCAL_B2B` or `INTERNATIONAL_B2B`.
- Returns active companies in that business track where the user is an `OWNER` or `ADMIN`.
- Each company includes its current seller `subscription`, or `null`. Both an
  unexpired `ACTIVE` subscription and a `PENDING` activation prevent another
  checkout for that company, without blocking other companies on the account.
- Returns `hasTrackCompany` so staff members can be told to contact an owner/admin rather than create a duplicate company.
- Returns the matching seller-onboarding URL when no company profile exists.
- Does not create a payment or modify a subscription.

### Admin package entitlement fields

`POST /api/admin/service-packages` and `PATCH /api/admin/service-packages` accept these structured seller entitlement fields in addition to the package display and pricing fields:

- `maxListings` — integer from 1 to 9999.
- `featuredListings`
- `verifiedBadgeEligible`
- `leadAccess`
- `analyticsAccess`
- `prioritySupport`
- `marketplaceVisibility`
- `sellerCanPostProducts`
- `sellerCanMessage`
- `sellerCanViewProfiles`
- `sellerCanAccessSupplierContacts` — reveals verified supplier contact details
  to active members of the subscribed seller company in the package track.
- `sellerCanReceiveInquiries`
- `sellerCanRespondDemands`
- `companyProfileVisibility`
- `maxTeamMembers` — integer from 1 to 9999.

Buyer package controls include:

- `buyerCanPostRequests` permits buying-request and product-inquiry creation.
- `buyerCanSaveProducts` permits saved-product reads and writes.
- `buyerCanViewSupplierProfiles` reveals supplier identity and full public profiles.
- `buyerCanUnlockSupplierContacts` permits private supplier contact grants.
- `buyerMaxRfqs` — combined posted-demand and private sourcing-request ceiling
  in the rolling 30-day window.
- `maxRequests` — supplier contact-detail unlock allowance for buyer packages.
- `buyerSelfServeUnlock` — whether the buyer spends unlocks directly or the
  sourcing desk issues them.
- `buyerCanMessageSuppliers` — permits authenticated listing inquiries and
  buyer replies for the matching marketplace.
- `buyerMaxSavedProducts` — saved-product allowance.

Company product-list responses include the resolved values under `quota.entitlements`. Product creation and archived-product restoration return `403` when the active/in-review listing count reaches `quota.max`, or when `marketplaceVisibility` is disabled.

### `GET /api/admin/service-packages`

Returns admin-managed package definitions. Optional filters:

- `track=LOCAL_B2B|INTERNATIONAL_B2B`
- `audience=SELLER|BUYER`

### `GET /api/admin/subscriptions`

Returns package payment/subscription records for admin management. Optional filters:

- `track=LOCAL_B2B|INTERNATIONAL_B2B`
- `status=PENDING|ACTIVE|EXPIRED|CANCELLED`

The admin UI uses the track filter server-side so Local and International subscription queues remain operationally separate. Stripe-validated subscriptions appear as `ACTIVE`; `PENDING` records represent sales-assisted payments awaiting admin confirmation.

### `PATCH /api/admin/subscriptions`

Performs an authorized subscription lifecycle action:

- `CHANGE_PACKAGE` requires `packageId`. The replacement must be active and
  match the subscription's existing audience and service track. It preserves
  status, payment reference, and access dates, resets `requestsRemaining` to
  the replacement package limit, and applies the replacement entitlements
  immediately.

- `APPROVE` activates a `PENDING` sales-assisted request.
- `REJECT` changes a `PENDING` request to `CANCELLED`.
- `CANCEL` immediately revokes an `ACTIVE` subscription and closes its access window.
- `REACTIVATE` starts a fresh access window for an `EXPIRED` or `CANCELLED`
  subscription, resets its package allowance, and expires conflicting active
  access for the same company or buyer service track.

Cancellation is intentionally a soft removal. Payment references and historical
subscription records are retained for audit and support workflows. After a
successful `CANCEL`, the subscriber receives a transactional email stating that
the package is inactive and access has been removed. Package-gated APIs evaluate
status, expiry, audience, track, entitlement flags, and quotas at request time;
cancelled access therefore stops working immediately without waiting for a
client refresh.

### `POST /api/company/packages/request`
Creates a pending seller package request for sales-assisted approval.

Requests are serialized by company inside a PostgreSQL transaction. Concurrent
clicks or retries return `409` after the first pending request is created.

### `POST /api/buyer/packages/request`
Creates a pending buyer package request for sales-assisted approval.

Requests are serialized by buyer and service track. Concurrent clicks or
retries cannot create multiple pending subscriptions.

### `POST /api/webhook`
Handles Stripe `checkout.session.completed` events for package purchases. For `PACKAGE_PURCHASE` metadata, it verifies the PaymentIntent succeeded, expires any conflicting active subscription for the same company/user track, then creates or updates an `ACTIVE` `UserSubscription` with `paymentReference = stripe:{paymentIntentId}`.

`UserSubscription.paymentReference` has a partial unique index (`NULL`
excluded), so two concurrent deliveries of the same webhook event — Stripe
delivers "at least once" and may retry — cannot both activate a subscription;
the loser hits a unique-constraint conflict and returns the row the winner
created instead of creating a duplicate.

---

## Company Leads Inbox API (Protected)

All company inbox operations require an authenticated active member of the
specified company. Seller operations additionally verify that the lead targets
the company directly or belongs to one of its listings.

### `GET /api/company/leads?companyId=<id>&role=seller`

Returns the company's incoming buyer requests, linked listings, reply totals,
and unread reply counts.

Requires the company's active `SELLER` package for its track to have
`leadAccess` — a company with no package, an expired one, or one whose
package excludes lead access gets `403 LEAD_ACCESS_REQUIRED` instead of an
empty inbox. `role=buyer` (outgoing requests) is not gated, since that view
is the company acting as a buyer, not receiving leads on its own listings.

A subscription whose `requestsRemaining` has hit zero is also treated as
lacking lead access, even if its time window (`endDate`) hasn't expired yet —
`403 LEAD_REQUESTS_EXHAUSTED` with a message telling the seller to purchase a
new package. This is the enforcement half of the metering described above:
the counter isn't just informational. Exhaustion only revokes lead access —
`maxListings`, `marketplaceVisibility`, etc. stay tied to `endDate` alone.

Exhaustion also frees the company to buy again *before* `endDate`:
`POST /api/packages/stripe`, `GET /api/packages/checkout-context`, and
`POST /api/company/packages/request` all treat an `ACTIVE` subscription with
`requestsRemaining <= 0` as non-blocking, the same as an expired one. Once
the new purchase activates, the existing "expire the company's other ACTIVE
subscription for this track" logic in `activatePaidPackageSubscription`
retires the exhausted row and the new one starts with a full allowance.

### `PATCH /api/company/leads`

When seller inbox access is inactive, `GET /api/company/leads` returns HTTP 200
with `leads: []`, `locked: true`, a `protectedCount`, a short message, and an
entitlement code. It never returns buyer identity, contact details, request
content, or messages in the locked response. Authorization failures remain
401/403.

Updates an owned lead's workflow status or notes.

### `POST /api/leads/[leadId]/replies`

Buyer replies require an active buyer package for the lead marketplace with
`buyerCanMessageSuppliers=true`. Missing entitlement returns `403` with
`BUYER_MESSAGE_ACCESS_REQUIRED`. Seller and admin replies retain their existing
authorization behavior.

When seller messaging is inactive, thread GET returns an empty locked thread
with `SELLER_MESSAGE_ACCESS_REQUIRED`. Message POST remains forbidden so a
client cannot bypass the UI.

For seller/admin replies, a lead linked to a registered user remains replyable
through the in-app inbox even when the original form did not copy an email onto
the lead. An anonymous lead with neither a linked account nor a captured email
returns `BUYER_EMAIL_REQUIRED`; its displayed buyer name is form data and does
not imply that the buyer registered an account. The seller conversation header
labels registered buyers, email-backed guest inquiries, and phone-only guest
inquiries separately.

### `DELETE /api/company/leads?companyId=<id>&id=<lead-id>`

Permanently deletes an owned lead and its conversation replies. The supplier UI
requires confirmation before calling this endpoint.

---

## Admin Leads API (Protected)

### `GET /api/admin/leads?status=NEW`
Fetch lead list for admin dashboard with status filter.

### `PATCH /api/admin/leads`
Update lead status (`NEW` | `CONTACTED` | `IN_PROGRESS` | `CONVERTED` | `CLOSED`).

## Seller listing entitlement response

Company listing APIs return seller entitlement keys using their package field
names: `sellerCanPostProducts`, `sellerCanMessage`, `sellerCanViewProfiles`,
`sellerCanAccessSupplierContacts`, `sellerCanReceiveInquiries`, and
`sellerCanRespondDemands`. Dashboard action
states must use these authoritative keys.

`GET /api/suppliers` returns `profileVisible` separately from `unlocked`.

The public company-profile contact gate always requests the `BUYER` catalog with
`feature=buyerCanUnlockSupplierContacts`, regardless of stale `audience` query
parameters or whether the account also owns a seller workspace. An active buyer
package that only includes profile viewing does not suppress contact-capable
upgrade choices. If contact allowance is exhausted, only compatible upgrades
that preserve the buyer's existing features and limits are presented. Pending
requests remain visible and are not duplicated.

For an active buyer subscription, a replacement package is purchasable only
when it is strictly higher-priced, preserves every enabled buyer capability,
does not reduce any allowance, and improves at least one capability or
allowance. The active package is labelled as current and cannot be repurchased.
Equal-priced, lower-priced, and capability-reducing packages remain visible for
comparison but have no purchase action. While another package request is
pending, only payment for that same pending package is allowed; checkout for a
different package is rejected server-side.
`profileVisible` can be granted by a seller package with
`sellerCanViewProfiles`; `unlocked` represents a buyer supplier-contact grant.
Seller profile access can reveal the real company identity and profile link,
but does not silently consume or bypass buyer contact-unlock quotas.
An active seller-company package with `sellerCanAccessSupplierContacts=true`
also returns supplier contacts as unlocked for company members. This seller
entitlement is package-term access and does not create or consume
`SupplierAccessGrant` rows.

The endpoint selects every `VERIFIED` company in the requested business track,
regardless of whether it was created by an administrator or supplier onboarding.
An active seller subscription or approved product is not required for directory
membership. `PENDING_VERIFICATION`, `DRAFT`, and `REJECTED` companies are not
returned. Existing viewer entitlements still determine which identity, profile,
and private contact fields are included in each result.

Locked supplier actions link to `/packages` with `audience=BUYER`, the relevant
`track`, a supported `feature` key (`buyerCanViewSupplierProfiles`,
`buyerCanUnlockSupplierContacts`, or `buyerCanMessageSuppliers`), and a safe
relative `continue` path. These parameters drive catalog recommendation and the
post-activation return link; they do not grant access.

When `feature` is one of the supported buyer supplier-entitlement keys, the
packages page forwards it to `GET /api/packages`. The API preserves the explicit
`audience=BUYER` selection even for a supplier-only account, because the user
arrived from a buyer-gated marketplace action. Ordinary package navigation
continues to follow the active workspace audience.

`POST /api/packages/stripe` permits an active buyer to purchase a different
package in the same track only when the target preserves every enabled buyer
capability and numeric allowance and improves at least one. The endpoint returns
`409` for the current package, a downgrade, or a lateral replacement. Payment
activation expires the previous active package only after successful payment.
## Buyer package enforcement

- Product inquiries and lead capture requests are free from package restrictions but require authentication.
- Buying-request and demand creation (`BuyerDemand`) are free for all authenticated buyers.
- Saved products / wishlist storage and retrieval are free for all authenticated buyers.
- Supplier profile viewing and supplier directory access are free for all buyers and visitors.
- Supplier messaging and conversation threads require an active buyer package with `buyerCanMessageSuppliers=true`.
- `GET /api/user/conversations` filters buyer conversation metadata based on active `buyerCanMessageSuppliers` access.
- `POST /api/leads/[leadId]/replies` requires active supplier messaging access for buyer replies.
