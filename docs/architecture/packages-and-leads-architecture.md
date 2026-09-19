# Architecture Document: Service Packages & Lead Management

## Database Schema (Prisma)

### Enums
- `LeadStatus`: `NEW` | `CONTACTED` | `IN_PROGRESS` | `CONVERTED` | `CLOSED`
- `LeadSource`: `PRODUCT_INQUIRY` | `SERVICE_REQUEST` | `PACKAGE_UPGRADE` | `DIRECT_CONTACT`
- `SubscriptionStatus`: `ACTIVE` | `EXPIRED` | `CANCELLED` | `PENDING`
- Runtime entitlement queries always require `ACTIVE`, `endDate >= now`, the
  matching package audience and track, and the relevant entitlement flag.
  Historical grants or approved listings do not bypass a cancelled or expired
  access window.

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
  buyerMaxRfqs          Int       @default(100)
  buyerMaxSavedProducts Int       @default(999)
  buyerSelfServeUnlock  Boolean   @default(true)
  buyerCanMessageSuppliers Boolean @default(true)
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

model SubscriptionReminderDelivery {
  id             String   @id @default(cuid())
  subscriptionId String
  milestoneDays  Int
  sentAt         DateTime @default(now())

  @@unique([subscriptionId, milestoneDays])
}

model ApiRateLimitBucket {
  id          String   @id @default(cuid())
  keyHash     String
  windowStart DateTime
  count       Int      @default(1)
  expiresAt   DateTime

  @@unique([keyHash, windowStart])
}
```

Migration `20260730110000_add_subscription_reminder_deliveries` adds an empty
delivery ledger; existing subscriptions are unchanged. Its unique key prevents
duplicate 30-, 7-, 1-, and 0-day reminders.

Migration `20260730123000_add_api_rate_limit_buckets` adds hashed fixed-window
request counters. It does not modify existing lead or subscription data.
Expired counters are removed by the authenticated subscription-reminder cron.

Migration `20260730130000_unique_subscription_payment_reference` adds the
partial unique index described above. Verified against production data before
applying: no existing rows shared a non-null `paymentReference`, so the index
creation could not fail and no historical row was touched.

## Package Payment Activation
- Seller package purchases start from a company dashboard and require owner/admin membership. The subscription is tied to `companyId`.
- The public `/packages` entry point resolves an eligible owner/admin company through `/api/packages/checkout-context`; it never calls seller checkout with a package ID alone.
- Missing authentication redirects to sign-in with a package-page callback. Missing company setup redirects to track-specific onboarding, whose callback returns the user to the same package track.
- Where several eligible companies exist, the buyer selects the company before checkout so subscription ownership is explicit.
- Seller package state is company-scoped. An active or pending package disables
  that company in the selection flow but does not block another eligible company
  managed by the same account.
- Buyer sourcing package purchases start from the buyer dashboard and are tied directly to `userId`.
- `POST /api/packages/stripe` creates the Stripe Checkout Session.
- `POST /api/webhook` handles `PACKAGE_PURCHASE` sessions after Stripe payment succeeds.
- Stripe-activated subscriptions store `paymentReference` as `stripe:{paymentIntentId}`.
- `paymentReference` has a partial unique index (`NULL` excluded). Stripe
  webhook delivery is at-least-once, so two concurrent deliveries of the same
  event can both reach the activation code's "already processed?" check
  before either has written a row; the index turns the loser into a
  unique-constraint conflict instead of a second activation, and the existing
  `P2002` handler returns the winner's row.
- Sales-assisted package requests still create `PENDING` subscriptions and are activated by admins.
- No missing-key or development fallback may activate a paid subscription. Package activation requires a signature-verified successful Stripe PaymentIntent or explicit admin approval of a sales-assisted request.
- Repeat checkout protection is service-track scoped and expiration aware: an active, unexpired subscription blocks another payment; an expired subscription does not.
- `resolvePackageAudience` is the canonical catalog resolver. A single-role
  account always receives packages for that role, regardless of a stale query
  parameter. Multi-role accounts preserve the audience declared by their
  active dashboard or marketplace entry point.
- Catalog consumers still declare their intended audience. The server returns
  the authoritative result in `catalogContext`, and clients use that result to
  choose buyer checkout or company-scoped seller selection.

## Seller Package Entitlements
- Structured entitlement fields are authoritative; descriptive `features` JSON is presentation content only.
- `maxListings` controls the active/in-review listing quota for the package track. The UI treats `9999` as unlimited.
- `featuredListings` grants featured-listing eligibility.
- `verifiedBadgeEligible` grants package eligibility only; company verification approval remains a separate compliance requirement.
- `leadAccess`, `analyticsAccess`, and `prioritySupport` identify enabled supplier services.
- `marketplaceVisibility` controls whether listings may enter or re-enter the marketplace workflow.
- `sellerCanPostProducts` controls listing creation, editing, and restoration.
- `sellerCanMessage` controls seller access to lead conversations and replies.
- `sellerCanViewProfiles` controls access to other companies' full profiles.
- `sellerCanAccessSupplierContacts` controls access to protected supplier phone
  and email details for members of the subscribed seller company.
- `sellerCanReceiveInquiries` controls whether buyers may submit inquiries to the seller.
- `sellerCanRespondDemands` controls responses to matching buyer demand posts.
- `companyProfileVisibility` controls whether the seller's company profile is publicly available.
- `maxTeamMembers` defines the package team allowance.
- `getCompanyAccessLevel` is the canonical server-side resolver. Supplier clients receive a resolved summary for display, but APIs remain the authorization source.

Customer-facing seller package surfaces only present enforceable capabilities
or clearly labeled operational services. Analytics, team capacity, and
featured placement remain configurable internally but are not advertised as
delivered functionality until their workflows exist. Verification is described
as eligibility to apply, priority support as a service, and `leadAccess` as
public-demand response access.

`leadAccess` also gates the company leads inbox directly (`GET
/api/company/leads`, seller role): without it, a company can still be
discovered and receive leads, but cannot view or manage its inbox. The seller
`requestsRemaining` counter is metered — each lead routed to a company
decrements its active `SELLER` subscription's allowance, floored at zero — and
`getCompanyAccessLevel` treats `requestsRemaining <= 0` as revoking
`hasLeadAccess`, independent of the package's `leadAccess` flag and of
`endDate`. Lead delivery itself is never blocked (a lead still reaches the
company and still decrements, floored at zero); only the seller's ability to
view/manage the inbox is cut off. Exhaustion does not touch `maxListings`,
`marketplaceVisibility`, or the other endDate-scoped entitlements — only lead
access.

An exhausted subscription (`ACTIVE`, unexpired, but `requestsRemaining <= 0`)
is deliberately excluded from every "does this company already have a
package for this track?" check that would otherwise block a new purchase
(`POST /api/packages/stripe`, `GET /api/packages/checkout-context`,
`POST /api/company/packages/request`). This lets a seller buy a fresh package
— a full new purchase, not a top-up — as soon as their allowance runs out,
rather than waiting for the time-based `endDate`. Activation of the new
purchase already expires the old row via the existing per-track "expire
other ACTIVE subscriptions for this company" step in
`activatePaidPackageSubscription`, so no separate cleanup was needed.

### Migration data impact
Existing seller packages are initialized with `maxListings = 9999` and the capabilities that paid subscriptions previously received implicitly. This preserves existing subscriber behavior until an administrator deliberately edits a package. New packages use conservative defaults.

Migration `20260731180000_add_seller_package_feature_switches` adds the six
independent seller switches with `false` database defaults. Existing seller
packages are backfilled from their prior `leadAccess` and
`marketplaceVisibility` behavior, and profile viewing is enabled to preserve
previous access. Buyer packages remain false for every seller-only switch.
No records are deleted or transformed.

Migration `20260730150000_add_buyer_messaging_entitlement` adds
`buyerCanMessageSuppliers=true` to existing packages. This preserves existing
paid buyer messaging until an administrator deliberately disables it. Accounts
without an active buyer package do not receive this entitlement.
## Buyer package feature switches

paid buyer messaging until an administrator deliberately disables it. Accounts
without an active buyer package do not receive this entitlement.
## Buyer package feature switches

`ServicePackage` stores buyer feature switches separately from its numerical
limits: `buyerCanPostRequests`, `buyerCanSaveProducts`,
`buyerCanViewSupplierProfiles`, and `buyerCanUnlockSupplierContacts`. Limits
have no effect unless their corresponding feature switch is enabled.

Migration `20260731193000_add_buyer_package_feature_switches` adds these
columns with safe defaults. Existing buyer packages are backfilled to `true`
to preserve already-sold access; newly created packages start with the switches
off until an administrator selects them. Existing saved products, requests and
supplier grants are retained when a feature is disabled; APIs stop exposing or
spending them until qualifying access becomes active again.

### Commercial Packages for Sellers Only & Free Buyer Access
- Commercial `ServicePackage` catalogs resolve strictly to `audience: "SELLER"`.
- Product posting, seller lead routing, and marketplace merchant privileges require an active `SELLER` package associated with an active company workspace.
- Sourcing on TradeEthiopia is 100% free and unmetered for buyers: contact unlocking, supplier messaging, supplier profile viewing, buying requests (RFQs), and saved products are free for registered buyers (`FREE_BUYER_ACCESS`).
- Buyers are never presented with paywalls, contact quotas, or package purchase prompts unless they register a company and seek to post products as a seller.
