# Architecture Document: Service Packages & Lead Management

## Database Schema (Prisma)

### Enums
- `LeadStatus`: `NEW` | `CONTACTED` | `IN_PROGRESS` | `CONVERTED` | `CLOSED`
- `LeadSource`: `PRODUCT_INQUIRY` | `SERVICE_REQUEST` | `PACKAGE_UPGRADE` | `DIRECT_CONTACT`
- `SubscriptionStatus`: `ACTIVE` | `EXPIRED` | `CANCELLED` | `PENDING`

### Models
```prisma
model Lead {
  id              String        @id @default(cuid())
  name            String
  phone           String
  email           String?
  itemRequested   String
  requestedAmount String
  budget          String?
  track           BusinessTrack @default(local_ecommerce)
  status          LeadStatus    @default(NEW)
  source          LeadSource    @default(PRODUCT_INQUIRY)
  notes           String?
  userId          String?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  user User? @relation("UserLeads", fields: [userId], references: [id], onDelete: SetNull)

  @@map("leads")
}

model ServicePackage {
  id           String             @id @default(cuid())
  slug         String             @unique
  name         String
  description  String
  price        Decimal            @db.Decimal(10, 2)
  currency     String             @default("ETB")
  durationDays Int                @default(30)
  maxRequests  Int                @default(10)
  features     Json               @default("[]")
  isPopular    Boolean            @default(false)
  isActive     Boolean            @default(true)
  createdAt    DateTime           @default(now())
  updatedAt    DateTime           @updatedAt

  subscriptions UserSubscription[]

  @@map("service_packages")
}

model UserSubscription {
  id                String             @id @default(cuid())
  userId            String
  companyId         String?
  packageId         String
  status            SubscriptionStatus @default(ACTIVE)
  startDate         DateTime           @default(now())
  endDate           DateTime
  requestsRemaining Int
  paymentReference  String?
  createdAt         DateTime           @default(now())
  updatedAt         DateTime           @updatedAt

  user    User           @relation("UserSubscriptions", fields: [userId], references: [id], onDelete: Cascade)
  company Company?       @relation("CompanySubscriptions", fields: [companyId], references: [id], onDelete: SetNull)
  package ServicePackage @relation(fields: [packageId], references: [id], onDelete: Cascade)

  @@map("user_subscriptions")
}
```

## Package Payment Activation
- Seller package purchases start from a company dashboard and require owner/admin membership. The subscription is tied to `companyId`.
- Buyer sourcing package purchases start from the buyer dashboard and are tied directly to `userId`.
- `POST /api/packages/stripe` creates the Stripe Checkout Session.
- `POST /api/webhook` handles `PACKAGE_PURCHASE` sessions after Stripe payment succeeds.
- Stripe-activated subscriptions store `paymentReference` as `stripe:{paymentIntentId}`.
- Sales-assisted package requests still create `PENDING` subscriptions and are activated by admins.
