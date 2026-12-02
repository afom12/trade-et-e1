# Consultancy Intake API

## Overview
Public API endpoint for submitting business growth and international trade consultancy consultation requests.

- **Route:** `POST /api/consultancy`
- **Auth:** Not required (public acquisition funnel)
- **Rate Limit:** 5 submissions per 10 minutes per IP address (via `consumeApiRateLimit` with namespace `consultancy-apply`)

## Request Body
```json
{
  "fullName": "Abebe Bikila",
  "companyOrg": "Horn Trade PLC",
  "phone": "+251911223344",
  "email": "abebe@example.com",
  "countryCity": "Addis Ababa, Ethiopia",
  "applicantType": "Exporter",
  "serviceInterested": "Export Market Entry & Readiness",
  "needDescription": "Looking for buyers",
  "businessDetails": "Specialty coffee exporter seeking direct buyers in Europe and the Americas.",
  "investmentSize": "ETB 10M–50M",
  "timeline": "1–3 Months",
  "documentUrl": "https://example.com/pitch.pdf",
  "preferredMode": "Online",
  "disclaimerAccepted": true
}
```

### Validation Constraints
- `fullName`: String (min 2 chars)
- `companyOrg`: String (optional)
- `phone`: String (international format accepted, min 7 digits)
- `email`: Valid email format
- `countryCity`: String (min 2 chars)
- `applicantType`: String (enum choice or custom)
- `serviceInterested`: String (enum choice)
- `needDescription`: String (enum choice)
- `businessDetails`: String (min 10 chars, max 5000 chars)
- `investmentSize`: String (optional)
- `timeline`: String (optional)
- `documentUrl`: Valid URL string (optional)
- `preferredMode`: String (optional)
- `disclaimerAccepted`: Boolean (must be `true`)

## Responses
- **201 Created**:
  ```json
  {
    "success": true,
    "applicationId": "cm...",
    "message": "Thank you for contacting TradeEthiopia Consultancy..."
  }
  ```
- **400 Bad Request**: Validation error message from Zod.
- **429 Too Many Requests**: Rate limit exceeded.
- **500 Internal Server Error**: Internal handling failure.
- **503 Service Unavailable**: The application was saved, but delivery to the
  consultancy mailbox could not be confirmed. The response includes the saved
  `applicationId` for manual follow-up.

## Notifications
On successful creation, two transactional emails are processed:
1. **Admin Notification**: Sent to `CONSULTANCY_EMAIL` (default:
   `consultancy@tradethiopia.com`) with the application reference, complete
   intake details, supporting attachment/link, and applicant Reply-To address.
   A `201` response is returned only after SMTP confirms this delivery.
2. **Applicant Confirmation**: Sent to the applicant's email address confirming
   receipt and next steps. Its delivery timestamp is recorded when successful.

Delivery audit fields (`adminEmailSentAt`, `confirmationEmailSentAt`, and
`emailDeliveryError`) make failed or incomplete notifications visible without
deleting the persisted application.
