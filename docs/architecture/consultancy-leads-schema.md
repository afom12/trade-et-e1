# Consultancy Leads Schema

## Overview
Additive schema update introducing the `ConsultancyLead` model and `ConsultancyLeadStatus` enum for tracking consultancy requests submitted via `/consultancy`.

## Data Impact Note
- **Additive-Only**: No existing tables, columns, or relations were modified or removed.
- **Table Name**: `consultancy_leads`
- **Enum**: `ConsultancyLeadStatus` (NEW, CONTACTED, CONSULTATION_SCHEDULED, PROPOSAL_SENT, WON, LOST, ARCHIVED)

## Schema Definition
```prisma
enum ConsultancyLeadStatus {
  NEW
  CONTACTED
  CONSULTATION_SCHEDULED
  PROPOSAL_SENT
  WON
  LOST
  ARCHIVED
}

model ConsultancyLead {
  id                 String                @id @default(cuid())
  fullName           String                @map("full_name")
  companyOrg         String?               @map("company_org")
  phone              String
  email              String
  countryCity        String                @map("country_city")
  applicantType      String                @map("applicant_type")
  serviceInterested  String                @map("service_interested")
  needDescription    String                @map("need_description")
  businessDetails    String                @map("business_details")
  investmentSize     String?               @map("investment_size")
  timeline           String?
  documentUrl        String?               @map("document_url")
  preferredMode      String?               @map("preferred_mode")
  disclaimerAccepted Boolean               @default(false) @map("disclaimer_accepted")
  status             ConsultancyLeadStatus @default(NEW)
  internalNotes      String?               @map("internal_notes")
  assignedTo         String?               @map("assigned_to")
  quotedPrice        Decimal?              @map("quoted_price") @db.Decimal(12, 2)
  currency           String                @default("ETB")
  createdAt          DateTime              @default(now()) @map("created_at")
  updatedAt          DateTime              @updatedAt @map("updated_at")

  @@index([status])
  @@index([createdAt])
  @@index([email])
  @@map("consultancy_leads")
}
```

The stored intake includes the selected business sector and email-delivery
audit metadata. `adminEmailSentAt` is populated only after the SMTP provider
accepts the internal consultancy notification. `confirmationEmailSentAt`
tracks the applicant acknowledgement independently, while
`emailDeliveryError` retains a non-secret operational failure summary.

Migration `20260917180000_add_consultancy_leads` is additive and
data-preserving. It creates the consultancy table for new environments and uses
`ADD COLUMN IF NOT EXISTS` for environments where the table was previously
introduced through schema synchronization. It does not delete or rewrite rows.

## Migration Execution
Applied idempotently using PostgreSQL `DO $$ ... CREATE TYPE ... CREATE TABLE IF NOT EXISTS` via direct execute, preserving database integrity without reset.
