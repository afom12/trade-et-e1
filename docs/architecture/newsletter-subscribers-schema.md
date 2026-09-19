# Newsletter Subscribers Schema

## Overview
Additive schema update introducing the `NewsletterSubscriber` model and `NewsletterSubscriberStatus` enum for persisting newsletter subscriptions submitted through the footer bar and global landing pages.

## Data Impact Note
- **Additive-Only**: No existing tables, columns, or relations were modified, dropped, or altered.
- **Table Name**: `newsletter_subscribers`
- **Enum**: `NewsletterSubscriberStatus` (`SUBSCRIBED`, `UNSUBSCRIBED`)
- **Indexes**: Unique index on `email`, single index on `status`, single index on `createdAt`.

## Schema Definition
```prisma
enum NewsletterSubscriberStatus {
  SUBSCRIBED
  UNSUBSCRIBED
}

model NewsletterSubscriber {
  id        String                     @id @default(cuid())
  email     String                     @unique
  status    NewsletterSubscriberStatus @default(SUBSCRIBED)
  createdAt DateTime                   @default(now())
  updatedAt DateTime                   @updatedAt

  @@index([status])
  @@index([createdAt])
  @@map("newsletter_subscribers")
}
```

## Operational Notes
- Applied via migration `20260918150000_add_newsletter_subscribers`.
- New subscriptions are upserted with `status: 'SUBSCRIBED'`. If an unsubscribed email resubscribes, its status is updated back to `SUBSCRIBED`.
