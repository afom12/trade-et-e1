# Newsletter Subscription API

## Overview
Public API endpoint for subscribing to the TradeEthiopia Market Intelligence & Factory Deals newsletter.

- **Route:** `POST /api/newsletter/subscribe`
- **Auth:** Not required (public subscription funnel)
- **Rate Limit:** 10 requests per 10 minutes per IP address (via `consumeApiRateLimit` with namespace `newsletter-subscribe`)

## Request Body
```json
{
  "email": "user@example.com"
}
```

### Validation Constraints
- `email`: Valid email string, trimmed, converted to lowercase, min 5 chars, max 255 chars.

## Responses
- **200 OK**:
  ```json
  {
    "success": true,
    "message": "Subscribed successfully",
    "status": "subscribed",
    "email": "user@example.com"
  }
  ```
- **400 Bad Request**:
  ```json
  {
    "error": "Please provide a valid email address"
  }
  ```
- **429 Too Many Requests**:
  ```json
  {
    "error": "Too many subscription attempts. Please wait a moment before trying again."
  }
  ```
- **500 Internal Server Error**:
  ```json
  {
    "error": "An unexpected error occurred while processing your subscription. Please try again."
  }
  ```

## Side Effects
1. **Database Persistence:** Upserts the subscriber record in `newsletter_subscribers` table with status `SUBSCRIBED`.
2. **Email System Notification:** Triggers a transactional welcome/confirmation email (`newsletter_subscription_confirmed`) to the subscriber's email address confirming their active subscription status.
