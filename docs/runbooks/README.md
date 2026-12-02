# Runbooks

Store operational procedures for production readiness and support.

Suggested files:
- `deploy.md`
- `rollback.md`
- `incident-response.md`
- `payment-failure-playbook.md`
- `stripe-checkout-webhook.md`
- `seller-onboarding-payment.md`
- `subscription-reminders.md`
- `subscription-access-removal.md`
- `package-manager-client-regeneration.md`
- `chapa-payment-gateway.md`
- `arifpay-payment-gateway.md`
- `bank-transfer-proforma.md`
- `local-development-database.md`
- `company-profile-not-found.md`
# Prisma schema changes in development

After changing `prisma/schema.prisma`, run `npx prisma generate` and apply the
matching migration. The shared Prisma client uses a schema-version marker so
Next.js hot reload does not keep a client generated from an older schema.
Restart the development server if a schema change predates that marker.
