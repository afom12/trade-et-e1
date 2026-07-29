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
  maxListings  Int                @default(5)
  featuredListings      Boolean   @default(false)
  verifiedBadgeEligible Boolean   @default(false)
  leadAccess            Boolean   @default(false)
  analyticsAccess       Boolean   @default(false)
  prioritySupport       Boolean   @default(false)
  marketplaceVisibility Boolean   @default(true)
  maxTeamMembers        Int       @default(1)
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
- The public `/packages` entry point resolves an eligible owner/admin company through `/api/packages/checkout-context`; it never calls seller checkout with a package ID alone.
- Missing authentication redirects to sign-in with a package-page callback. Missing company setup redirects to track-specific onboarding, whose callback returns the user to the same package track.
- Where several eligible companies exist, the buyer selects the company before checkout so subscription ownership is explicit.
- Buyer sourcing package purchases start from the buyer dashboard and are tied directly to `userId`.
- `POST /api/packages/stripe` creates the Stripe Checkout Session.
- `POST /api/webhook` handles `PACKAGE_PURCHASE` sessions after Stripe payment succeeds.
- Stripe-activated subscriptions store `paymentReference` as `stripe:{paymentIntentId}`.
- Sales-assisted package requests still create `PENDING` subscriptions and are activated by admins.
- No missing-key or development fallback may activate a paid subscription. Package activation requires a signature-verified successful Stripe PaymentIntent or explicit admin approval of a sales-assisted request.
- Repeat checkout protection is service-track scoped and expiration aware: an active, unexpired subscription blocks another payment; an expired subscription does not.
- Catalog consumers always declare their audience. The public `/packages` seller catalog requests `audience=SELLER`; marketplace supplier-access grids and the buyer dashboard request `audience=BUYER`. This prevents a card from being rendered with a checkout payload that is invalid for its ownership model.

## Seller Package Entitlements
- Structured entitlement fields are authoritative; descriptive `features` JSON is presentation content only.
- `maxListings` controls the active/in-review listing quota for the package track. The UI treats `9999` as unlimited.
- `featuredListings` grants featured-listing eligibility.
- `verifiedBadgeEligible` grants package eligibility only; company verification approval remains a separate compliance requirement.
- `leadAccess`, `analyticsAccess`, and `prioritySupport` identify enabled supplier services.
- `marketplaceVisibility` controls whether listings may enter or re-enter the marketplace workflow.
- `maxTeamMembers` defines the package team allowance.
- `getCompanyAccessLevel` is the canonical server-side resolver. Supplier clients receive a resolved summary for display, but APIs remain the authorization source.

### Migration data impact
Existing seller packages are initialized with `maxListings = 9999` and the capabilities that paid subscriptions previously received implicitly. This preserves existing subscriber behavior until an administrator deliberately edits a package. New packages use conservative defaults.
