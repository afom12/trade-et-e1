# Package Manager Prisma Client Regeneration & Recovery

## Incident Overview
When navigating to `/dashboard/package-manager`, the UI displayed an error:
`Cannot read properties of undefined (reading 'findMany')`
and the server logged:
`{"level":"ERROR","event":"PACKAGE_CONTROLLER_UNHANDLED_ERROR","module":"package-manager","message":"Cannot read properties of undefined (reading 'findMany')"}`

## Root Cause
1. `NewPkgPlan`, `NewPkgSubscription`, and `NewPkgEvent` are defined in `prisma/schema.prisma` with generator client output directed to `app/generated/prisma`.
2. The `app/generated/prisma` directory is excluded by `.gitignore`.
3. When switching branches or updating code without running `prisma generate`, the local Prisma client delegates (`prisma.newPkgPlan`, `prisma.newPkgSubscription`, `prisma.newPkgEvent`) are missing from the generated client.
4. During Next.js HMR in development, `lib/prisma.ts` cached the global client instance across reloads. The previous guard checked only for `newPkgSubscription` and used an older `PRISMA_SCHEMA_VERSION`.

## Remediation Steps
1. **Regenerate Prisma Client**:
   ```bash
   npx prisma generate
   ```
2. **Prisma Client Cache Guard**:
   In `lib/prisma.ts`, `PRISMA_SCHEMA_VERSION` was updated and `canReuseClient` now requires all required package delegates to exist on the client instance (`newPkgPlan`, `newPkgSubscription`, `newPkgEvent`):
   ```typescript
   const canReuseClient =
     Boolean(globalForPrisma.prisma) &&
     (process.env.NODE_ENV === "production" ||
       globalForPrisma.prismaSchemaVersion === PRISMA_SCHEMA_VERSION) &&
     Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.newPkgPlan) &&
     Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.newPkgSubscription) &&
     Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.newPkgEvent);
   ```
3. **Restart the Next.js Dev Server**:
   If running locally, restart `npm run dev` to ensure the Node process picks up the newly generated artifacts.
