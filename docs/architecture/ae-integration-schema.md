# AliExpress Integration Schema

## Overview
The AliExpress integration connects the internal application with AliExpress for fetching products, categories, placing orders, and handling access tokens. It was migrated from Drizzle ORM to Prisma ORM.

## Models

### 1. `AePayment`
Records payment transactions related to AliExpress orders.
- `id` (String, @id, @default(cuid()))
- `userId` (String) - Foreign key to `User` table (migrated from integer in Drizzle to match Next.js App Router Better Auth string keys).
- `amount` (String)
- `currency` (String)
- `status` (String)
- `transactionId` (String)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

### 2. `AeAccessToken`
Stores short-lived access tokens and refresh tokens required to make authenticated requests to the AliExpress API on behalf of the user or system.
- `id` (String, @id, @default(cuid()))
- `access_token` (String?)
- `refresh_token` (String?)
- `expire_time` (String?)
- `refresh_token_valid_time` (String?)
- `user_id` (String) - Foreign key to `User` table.
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

### 3. `AeOrder`
Tracks AliExpress product orders placed through the platform.
- `id` (String, @id, @default(cuid()))
- `userId` (String) - Foreign key to `User` table.
- `aliexpressOrderId` (String)
- `status` (String)
- `totalAmount` (String)
- `currency` (String)
- `shippingAddress` (Json?)
- `items` (Json?)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

## Relationships
- A `User` can have multiple `AePayment` records.
- A `User` can have multiple `AeAccessToken` records (typically one active).
- A `User` can have multiple `AeOrder` records. 

*Note: In the migration from Drizzle to Prisma, the raw AliExpress integer `userId` columns were converted into `String` foreign keys to align with the core application's user identity system.*
