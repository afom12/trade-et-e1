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

- `200 OK`: Request succeeded, returns verified companies sorted by trust badge status and creation date (up to 30 entries). A trust badge never makes an unverified company publicly eligible.
- `500 Internal Server Error`: Returns `{ "error": "Failed to fetch featured suppliers" }` if database query fails.

### Data Model & Ordering Rules

1. Returns companies matching `isTrustBadge: true` OR `status: "VERIFIED"`.
2. Sorted primarily by `isTrustBadge` descending (featured badge suppliers first) and secondarily by `createdAt` descending.
3. Limited to top 30 active supplier entries.
