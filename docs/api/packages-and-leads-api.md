# API Specification: Service Packages & Lead Capture

## Public Lead API

### `POST /api/leads`
Submit a new lead capture request.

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

### `GET /api/packages/me`
Fetches the signed-in user's package summary for lightweight UI surfaces such as the account dropdown.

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

If the user has no active or pending package, `plan` is `null`.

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

### `POST /api/company/packages/request`
Creates a pending seller package request for sales-assisted approval.

### `POST /api/buyer/packages/request`
Creates a pending buyer package request for sales-assisted approval.

### `POST /api/webhook`
Handles Stripe `checkout.session.completed` events for package purchases. For `PACKAGE_PURCHASE` metadata, it verifies the PaymentIntent succeeded, expires any conflicting active subscription for the same company/user track, then creates or updates an `ACTIVE` `UserSubscription` with `paymentReference = stripe:{paymentIntentId}`.

---

## Company Leads Inbox API (Protected)

All company inbox operations require an authenticated active member of the
specified company. Seller operations additionally verify that the lead targets
the company directly or belongs to one of its listings.

### `GET /api/company/leads?companyId=<id>&role=seller`

Returns the company's incoming buyer requests, linked listings, reply totals,
and unread reply counts.

### `PATCH /api/company/leads`

Updates an owned lead's workflow status or notes.

### `DELETE /api/company/leads?companyId=<id>&id=<lead-id>`

Permanently deletes an owned lead and its conversation replies. The supplier UI
requires confirmation before calling this endpoint.

---

## Admin Leads API (Protected)

### `GET /api/admin/leads?status=NEW`
Fetch lead list for admin dashboard with status filter.

### `PATCH /api/admin/leads`
Update lead status (`NEW` | `CONTACTED` | `IN_PROGRESS` | `CONVERTED` | `CLOSED`).
