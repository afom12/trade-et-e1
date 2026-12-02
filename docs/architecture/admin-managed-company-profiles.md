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

## Profile readiness (2026-11-16)

`lib/company-readiness.ts` is the single rule for how complete a company
profile is and whether buyers may see it in featured supplier lists. It is
pure and client-safe; `lib/company-readiness-data.ts` adds the server-side
counts (approved listings, active owners) in grouped queries.

| Step | Items (required in bold) |
| --- | --- |
| About & identity | **tagline**, **About description** |
| Logo & storefront images | **logo**, hero banner, facility photo |
| Company facts | year established, team size, operating hours, why buy from us |
| Export & logistics | export markets, export capabilities, shipping terms, payment terms |
| Certifications | certifications |
| Contact & address | **phone or email**, **city**, street address |
| Owner account | an active `OWNER` member |
| Products | **at least one approved B2B or Local listing** |
| Verification | **company status `VERIFIED`** |

- `percent` is done items / all 20 items.
- `publicReady` is true when every required item is done.
- Blank or whitespace-only text counts as empty.

**Public lists (changed 2026-11-16, same day):** the first version hid
incomplete profiles. With 1 of 14 verified companies complete, the homepage
strip showed a single company, so the rule became "every verified company,
complete profiles first". `listVerifiedCompaniesCompleteFirst`
(`lib/company-readiness-data.ts`) feeds `getHomepageSuppliers` and
`GET /api/suppliers/featured`: verified companies (locked sellers are never
`VERIFIED`), ordered complete first, then featured (`isTrustBadge`), then
newest. Incomplete ones show initials instead of a logo and their track
instead of a tagline. Unverified companies are never listed.

`PUBLIC_READY_COMPANY_WHERE` is the Prisma form of `publicReady`, now used for
counts (admin dashboard "Supplier profiles"). It treats `NULL` and `""` as empty. A whitespace-only value would pass the
query but not `getCompanyReadiness`; the profile API trims input, so this does
not occur through the app.

No schema change: readiness is computed from existing columns and relations.
Nothing is written or deleted, so there is no data impact.
