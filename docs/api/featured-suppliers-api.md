# Featured & Verified Suppliers API

## Fetch Featured Suppliers

- Method: `GET`
- Endpoint: `/api/suppliers/featured`
- Auth: None (Public access)

### Response

```json
{
  "success": true,
  "companies": [
    {
      "id": "cm123abc...",
      "displayName": "Ethiopian Fine Coffee Exporters",
      "legalName": "Ethiopian Fine Coffee Exporters PLC",
      "businessTrack": "INTERNATIONAL_B2B",
      "city": "Addis Ababa",
      "region": "Addis Ababa",
      "countryCode": "ET",
      "status": "VERIFIED",
      "isTrustBadge": true,
      "createdAt": "2026-08-01T10:00:00.000Z"
    }
  ]
}
```

### Response Status Codes

- `200 OK`: Request succeeded, returns verified companies, complete profiles first (up to 30 entries). A trust badge never makes an unverified company publicly eligible. Contact details are never included.
- `500 Internal Server Error`: Returns `{ "error": "Failed to fetch featured suppliers" }` if database query fails.

### Data Model & Ordering Rules

1. Returns companies with `status: "VERIFIED"` (`listVerifiedCompaniesCompleteFirst` in `lib/company-readiness-data.ts`, since 2026-11-16). `isTrustBadge` never makes a company eligible on its own.
2. Sorted: complete profiles first (tagline, About description, logo, city, a phone or email, and at least one approved B2B or Local listing), then `isTrustBadge` descending, then `createdAt` descending.
3. Limited to 30 entries. Each also carries `logoUrl`, `tagline` and `publicReady` (whether the profile is complete).
