-- Speeds up the admin Users list, which sorts by "createdAt" by default
-- (app/(dashboard)/dashboard/users/page.tsx) and was doing a sequential scan
-- to satisfy that ORDER BY without an index.
CREATE INDEX IF NOT EXISTS "user_createdAt_idx" ON "user"("createdAt");
