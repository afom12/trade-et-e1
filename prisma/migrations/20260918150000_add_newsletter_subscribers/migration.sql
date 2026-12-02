-- Additive newsletter subscribers table and status enum.
-- Data impact: creates a new table and enum only; no existing rows are changed or removed.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'NewsletterSubscriberStatus') THEN
    CREATE TYPE "NewsletterSubscriberStatus" AS ENUM (
      'SUBSCRIBED',
      'UNSUBSCRIBED'
    );
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "newsletter_subscribers" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "status" "NewsletterSubscriberStatus" NOT NULL DEFAULT 'SUBSCRIBED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "newsletter_subscribers_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "newsletter_subscribers_email_key" ON "newsletter_subscribers"("email");
CREATE INDEX IF NOT EXISTS "newsletter_subscribers_status_idx" ON "newsletter_subscribers"("status");
CREATE INDEX IF NOT EXISTS "newsletter_subscribers_createdAt_idx" ON "newsletter_subscribers"("createdAt");
