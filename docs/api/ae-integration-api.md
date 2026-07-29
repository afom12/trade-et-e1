# AliExpress API Integration

## Overview
This document describes the API endpoints introduced under `/api/ae/*` to facilitate integration with the AliExpress open platform. All external requests are cryptographically signed using the AliExpress `app_key` and `app_secret`.

## Base Path
`/api/ae`

## Authentication
Most routes check for a valid internal user session using `better-auth`. However, the server itself authenticates with AliExpress using signed payloads and tokens stored in the `AeAccessToken` model.

## Endpoints

### `GET /api/ae/callback`
Handles the OAuth callback from AliExpress.
- **Purpose**: Receives the `code` parameter after an admin authorizes the app on AliExpress, fetches the system access token, and stores it in the `AeAccessToken` database.
- **Authorization flow**: Admins should start from `/api/ae/authorize`, which builds the AliExpress OAuth URL server-side using `ALIEXPRESS_APP_KEY` and a callback of `{baseUrl}/api/ae/callback`. The base URL resolves from `NEXT_BASE_URL`, then `NEXT_PUBLIC_APP_URL`, then `BETTER_AUTH_URL`, then the request origin.
- **Access control**: Requires a signed-in internal admin session before saving tokens. AliExpress `user_id`/`havana_id` are stored as provider metadata only; `AeAccessToken.userId` stores the internal admin user ID.

### `GET /api/ae/authorize`
Redirects an admin to AliExpress OAuth.
- **Purpose**: Centralizes the authorize URL so deployed domain changes only require the runtime base URL/request origin to be correct. The client does not need `NEXT_PUBLIC_ALIEXPRESS_APP_KEY`.

### `GET /api/ae/get-access-token`
Retrieves a valid access token for API requests.
- **Purpose**: Checks the `AeAccessToken` table for an existing token. Uses it to authenticate subsequent AE API calls.

### `GET /api/ae/refresh-access-token`
Refreshes an expired access token.
- **Purpose**: Contacts AliExpress with the stored refresh token to get a new access token and updates the database.
- **Refresh behavior**: Uses the newest stored `AeAccessToken.refreshToken`. If AliExpress returns only a fresh access token, the server carries forward the previous refresh token and existing provider metadata.

### `GET /api/ae/categories`
Fetches standard AliExpress product categories.
- **Purpose**: Queries `aliexpress.ds.category.get` and returns the hierarchical category list.

### `GET /api/ae/products`
Fetches a paginated feed of recommended AliExpress products.
- **Query Params**:
  - `feed_name`: The feed ID/name.
  - `page_no`: Page number for pagination.
- **Purpose**: Queries `aliexpress.ds.recommend.feed.get` with the signed payload.
- **Data source**: Returns live AliExpress data by default. Mock catalog fallback is disabled unless `AE_ENABLE_MOCK_CATALOG_FALLBACK=true`.
- **Token handling**: Uses the latest stored AE token and refreshes it automatically when it is within five minutes of expiry.
- **Feed names**: Uses the query `feed_name`, then `AE_DEFAULT_FEED_NAME`, then `DS_Global_topsellers`. If that feed returns zero products, the route calls `aliexpress.ds.feedname.get`, reads returned `promo_name` values, and retries `aliexpress.ds.recommend.feed.get` with those live feed names. `AE_FEED_APP_SIGNATURE` can be set when AliExpress provides an app signature for feedname discovery.

### `GET /api/ae/product/[id]`
Detailed product information.
- **Path Params**: `id` - AliExpress Product ID.
- **Purpose**: Queries `aliexpress.ds.product.get` (or equivalent sync method) for specific product specifications, prices, and shipping info.
- **Data source**: Returns live AliExpress data by default. Mock product detail fallback is disabled unless `AE_ENABLE_MOCK_CATALOG_FALLBACK=true`.
- **Token handling**: Uses the latest stored AE token and refreshes it automatically when it is within five minutes of expiry.

### `POST /api/ae/get-freight-info`
Calculates live AliExpress freight for the selected product, SKU, quantity, and destination country.
- **Purpose**: Calls `aliexpress.logistics.buyer.freight.get` before an item can be added to the local cart.
- **Fallback policy**: Returns an error by default when AliExpress rejects freight calculation. Mock freight is only returned when `AE_ENABLE_MOCK_CATALOG_FALLBACK=true`.

### `POST /api/ae/place-order`
Submits a dropshipping order to AliExpress.
- **Body Params**: Requires product IDs, logistics information, and shipping address.
- **Purpose**: Constructs the `aliexpress.trade.buy.placeorder` payload and submits it.
- **Checkout flow**: Global product cards route buyers to the product detail page first. The detail page fetches SKU options and `/api/ae/get-freight-info`, stores the selected SKU/logistics option in the local cart, and `/global/cart` initializes Stripe payment through `/api/ae/stripe`. The Stripe webhook calls the same server-side order placement helper after payment succeeds. Buyers should not be sent directly to AliExpress for the primary buy flow.
- **Fallback policy**: Does not create a sourcing-lead success response by default. If AliExpress rejects the order, the route returns an error and the cart remains intact.
- **Access control**: Requires a signed-in TradeEthiopia user session when called directly.
- **Direct placement guard**: Disabled by default. Set `AE_ALLOW_DIRECT_PLACE_ORDER=true` only for controlled admin/testing scenarios; paid checkout should use Stripe and the webhook.

### `GET /api/ae/order-detail`
Retrieves details of an existing AliExpress order.
- **Query Params**: `order_id` - The AE order ID.
- **Purpose**: Queries `aliexpress.trade.ds.order.get` for tracking and status updates.

### `POST /api/ae/stripe`
Handles payment initialization for AliExpress orders.
- **Purpose**: Validates the signed-in user's cart, stores a pending `AeCheckoutSession`, creates a Stripe Checkout Session, and returns the hosted checkout URL.
- **Body Params**: `{ cart: string }`, where `cart` is a JSON string of cart items containing product ID, SKU attributes, quantity, item price, currency, and selected logistics.
- **Success URL**: Redirects to `/global/thank-you?session_id={CHECKOUT_SESSION_ID}`.
- **Cancel URL**: Redirects to `/global/cart?payment=cancelled`.
- **Webhook dependency**: Payment capture and AliExpress order placement are completed by `POST /api/webhook` on `checkout.session.completed`.
- **Environment**: Requires `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SIGNING_SECRET`, `AE_ALLOW_DIRECT_PLACE_ORDER=false`, and a public base URL from `NEXT_BASE_URL`, `NEXT_PUBLIC_APP_URL`, or `BETTER_AUTH_URL`.

### `POST /api/webhook`
Handles Stripe webhooks.
- **Purpose**: Verifies the Stripe signature, handles `checkout.session.completed` for `ALIEXPRESS_ORDER` sessions, records `AePayment` rows, submits the AliExpress order, stores returned `AeOrder` IDs, and marks the checkout session complete.
- **Idempotency**: Reuses the Stripe PaymentIntent ID to avoid duplicate payment rows when Stripe retries webhook delivery.
- **Failure state**: If payment succeeds but AliExpress placement fails, the `AeCheckoutSession` status is set to `AE_FAILED` with an error message for support review and webhook retry.

## Signatures
Utilities under `lib/aeURL.ts` and `lib/aeURLOld.ts` generate SHA256 signatures of the parameters using the `ALIEXPRESS_SECRET` to securely communicate with the AliExpress API without exposing the secret.
