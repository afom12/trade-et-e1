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
  packageId         String
  status            SubscriptionStatus @default(ACTIVE)
  startDate         DateTime           @default(now())
  endDate           DateTime
  requestsRemaining Int
  createdAt         DateTime           @default(now())
  updatedAt         DateTime           @updatedAt

  user    User           @relation("UserSubscriptions", fields: [userId], references: [id], onDelete: Cascade)
  package ServicePackage @relation(fields: [packageId], references: [id], onDelete: Cascade)

  @@map("user_subscriptions")
}
```
