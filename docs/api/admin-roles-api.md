# Admin Roles API

## Create Role

- Method: `POST`
- Endpoint: `/api/admin/roles`
- Auth: Required (active user session)

### Request Body

```json
{
  "name": "Finance Manager",
  "code": "FINANCE_MANAGER"
}
```

Notes:
- `code` is optional. If omitted, server derives it from `name`.
- Role code is normalized to uppercase snake case.

### Response

- `201`: `{ "role": { "id": "...", "code": "FINANCE_MANAGER", "name": "Finance Manager" } }`
- `400`: `{ "error": "validation message" }`
- `401`: `{ "error": "Unauthorized" }`
- `409`: `{ "error": "A role with this code already exists." }`
- `500`: `{ "error": "Failed to create role." }`
