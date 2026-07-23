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

### `POST /api/packages`
Subscribe user to a service package.

**Payload:**
```json
{
  "packageId": "pkg_silver_b2b"
}
```

---

## Admin Leads API (Protected)

### `GET /api/admin/leads?status=NEW`
Fetch lead list for admin dashboard with status filter.

### `PATCH /api/admin/leads`
Update lead status (`NEW` | `CONTACTED` | `IN_PROGRESS` | `CONVERTED` | `CLOSED`).
