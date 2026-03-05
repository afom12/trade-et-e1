# Admin Users API

## Assign Role to User

- Method: `POST`
- Endpoint: `/api/admin/users/:userId/assign-role`
- Auth: Required (active admin session)

### Request Body

```json
{
  "roleId": "cm9..."
}
```

### Response

- `200`: `{ "success": true, "role": { "id": "...", "code": "ADMIN", "name": "Admin" } }`
- `400`: `{ "error": "validation message" }`
- `401`: `{ "error": "Unauthorized" }`
- `403`: `{ "error": "Forbidden. Admin access required." }`
- `404`: `{ "error": "User not found." | "Role not found." }`
- `500`: `{ "error": "Failed to assign role." }`

### Data Effects

- Inserts (or keeps) a `UserRole` relation for `(userId, roleId)`.
- When assigned role code is `ADMIN`, it also syncs Better Auth user role:
  - `user.role = "admin"`
