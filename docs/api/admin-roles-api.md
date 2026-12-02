# Admin Roles API

## Create Role

- Method: `POST`
- Endpoint: `/api/admin/roles`
- Auth: Required (active admin session)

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
- `403`: `{ "error": "Forbidden. Admin access required." }`
- `409`: `{ "error": "A role with this code already exists." }`
- `500`: `{ "error": "Failed to create role." }`

## Remove User Role Assignment

- Method: `DELETE`
- Endpoint: `/api/admin/roles/:roleId/users/:userId`
- Auth: Required (active admin session)

### Response

- `200`: `{ "success": true }`
- `401`: `{ "error": "Unauthorized" }`
- `403`: `{ "error": "Forbidden. Admin access required." }`
- `404`: `{ "error": "Role assignment not found." }`
- `409`: `{ "error": "At least one admin must remain. You cannot remove the last admin." }`
- `500`: `{ "error": "Failed to remove role assignment." }`

### Data Effects

- Deletes `UserRole` relation for `(userId, roleId)`.
- If the removed role is `ADMIN` and no other `ADMIN` assignment remains for the user, base `user.role` is synced to `"user"`.
- Prevents removing an `ADMIN` assignment when it would leave the platform with zero admins.
