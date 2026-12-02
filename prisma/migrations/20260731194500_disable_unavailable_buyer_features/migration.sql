UPDATE "service_packages"
SET
  "analyticsAccess" = false,
  "prioritySupport" = false
WHERE "audience" = 'BUYER';
