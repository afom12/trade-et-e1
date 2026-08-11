# Admin-managed company profiles

Admin-created and supplier-created companies remain the same `Company` entity.
The admin storefront editor writes that record through the same zod-validated
profile API used by company managers, with an explicit admin authorization path.
It does not establish an impersonated supplier session.

Empty public profiles use a response-time presentation fallback rather than
persisting invented profile content. `deriveCompanyProfileDefaults` uses only
stored identity/location fields, verification status, business track, and the
count of approved listings. The API marks this copy as generated. Once an admin
or company owner saves authored content, it replaces the corresponding fallback.

Supplier access is delegated by linking an existing `User` to the company with
an active `CompanyMember` owner record and the `SUPPLIER` role. Authentication
credentials remain owned by Better Auth and are never created or exposed through
company-management APIs. Package records remain managed through the existing
admin subscription workflow and continue to reference the same company ID.
