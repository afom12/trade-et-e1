# AliExpress Integration Schema

## Overview
The AliExpress integration connects TradeEthiopia to AliExpress for product discovery, freight calculation, paid checkout, order placement, order lookup, and token storage. The current implementation uses Prisma models with Better Auth string user IDs.

## Models

### `AeCheckoutSession`
Stores the local checkout state created before redirecting the buyer to Stripe.
- `id` - Internal checkout ID stored in Stripe metadata and `client_reference_id`.
- `userId` - Optional relation to `User`; set null if the user is deleted.
- `stripeSessionId` - Stripe Checkout Session ID, unique when present.
- `stripePaymentIntentId` - Stripe PaymentIntent ID, unique when present.
- `amount`, `currency` - Total amount submitted to Stripe.
- `cart` - Normalized AliExpress order payload and supporting checkout fields.
- `status` - `PENDING`, `PROCESSING`, `PAYMENT_FAILED`, `AE_FAILED`, or `COMPLETE`.
- `error` - Latest processing error for support review.
- `createdAt`, `updatedAt`.

### `AePayment`
Records payment transactions related to AliExpress orders.
- `id` - Auto-incrementing internal ID.
- `userId` - Optional relation to `User`.
- `productId`, `skuAttr`, `productCount` - Purchased item information.
- `stripePaymentId`, `stripePaymentCurrency`, `stripePrice` - Stripe PaymentIntent details.
- `createdAt`.

### `AeAccessToken`
Stores AliExpress access tokens and refresh tokens required to make authenticated requests.
- `id` - Auto-incrementing internal ID.
- `userId` - Internal admin user that authorized or refreshed the token.
- `accessToken`, `refreshToken`, `expireTime`, `refreshTokenValidTime`, and provider metadata.

### `AeOrder`
Tracks AliExpress order IDs created through the platform.
- `id` - Auto-incrementing internal ID.
- `userId` - Optional relation to `User`.
- `orderId` - AliExpress order ID.

## Checkout Flow
1. `/global/cart` posts the normalized cart to `POST /api/ae/stripe`.
2. The API creates an `AeCheckoutSession`, then creates a Stripe Checkout Session.
3. Stripe redirects the buyer to hosted checkout.
4. Stripe calls `POST /api/webhook` with `checkout.session.completed`.
5. The webhook verifies the signature, records `AePayment` rows, places the AliExpress order through the shared server helper, stores returned `AeOrder` IDs, and marks the checkout `COMPLETE`.

## Relationships
- A `User` can have multiple `AeCheckoutSession` records.
- A `User` can have multiple `AePayment` records.
- A `User` can have multiple `AeAccessToken` records.
- A `User` can have multiple `AeOrder` records.
