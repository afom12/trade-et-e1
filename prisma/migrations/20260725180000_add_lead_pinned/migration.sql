-- Allow admins to pin important/urgent leads to the top of the leads inbox.
ALTER TABLE "leads" ADD COLUMN "pinned" BOOLEAN NOT NULL DEFAULT false;
