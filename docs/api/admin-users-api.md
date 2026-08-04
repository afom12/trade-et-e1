# Admin Users API

## Create User

- Method: `POST`
- Endpoint: `/api/admin/users`
- Auth: Required (active admin session)

### Request Body

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "SecretPassword123",
  "roleId": "role_id_here",
  "emailVerified": true
}
```

### Response

- `201`: `{ "success": true, "userId": "..." }`
- `400`: `{ "error": "validation message" }`
- `401`: `{ "error": "Unauthorized" }`
- `403`: `{ "error": "Forbidden. Admin access required." }`
- `409`: `{ "error": "A user with this email address already exists." }`
- `500`: `{ "error": "Failed to create user." }`

---

## Bulk User Actions

- Method: `POST`
- Endpoint: `/api/admin/users/bulk-action`
- Auth: Required (active admin session)

### Request Body

```json
{
  "userIds": ["user_id_1", "user_id_2"],
  "action": "activate" | "deactivate" | "delete"
}
```

### Response

- `200`: `{ "success": true, "count": 2, "message": "Successfully activated 2 user account(s)." }`
- `400`: `{ "error": "validation message" | "Cannot perform bulk actions on your own active admin account." }`
- `401`: `{ "error": "Unauthorized" }`
- `403`: `{ "error": "Forbidden. Admin access required." }`
- `500`: `{ "error": "Failed to execute bulk user action." }`

---

## Delete User

- Method: `DELETE`
- Endpoint: `/api/admin/users/:userId`
- Auth: Required (active admin session)

### Response

- `200`: `{ "success": true, "message": "User deleted successfully." }`
- `400`: `{ "error": "You cannot delete your own admin account." }`
- `401`: `{ "error": "Unauthorized" }`
- `403`: `{ "error": "Forbidden. Admin access required." }`
- `404`: `{ "error": "User not found." }`
- `500`: `{ "error": "Failed to delete user." }`

---

## Reset User Password

- Method: `POST`
- Endpoint: `/api/admin/users/:userId/reset-password`
- Auth: Required (active admin session)

### Request Body

```json
{
  "newPassword": "NewSecurePassword123"
}
```

### Response

- `200`: `{ "success": true, "message": "Password updated for Jane Doe." }`
- `400`: `{ "error": "validation message" }`
- `401`: `{ "error": "Unauthorized" }`
- `404`: `{ "error": "User not found." }`
- `500`: `{ "error": "Failed to reset password." }`

---

## Send Email to User

- Method: `POST`
- Endpoint: `/api/admin/users/:userId/send-email`
- Auth: Required (active admin session)

### Request Body

```json
{
  "subject": "Notice regarding your account",
  "message": "Hello Jane, please verify your company profile."
}
```

### Response

- `200`: `{ "success": true, "message": "Email sent to jane@example.com." }`
- `400`: `{ "error": "validation message" }`
- `401`: `{ "error": "Unauthorized" }`
- `404`: `{ "error": "User not found." }`
- `500`: `{ "error": "Failed to send email." }`

---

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
