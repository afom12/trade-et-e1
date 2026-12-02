# Feature: Role Directory View and Remove Actions

## Summary

The Roles table at `/dashboard/users/roles` now includes an `Action` column with a `View` button (eye icon + text).

## Behavior

- Clicking `View` opens a modal for the selected role.
- The modal lists assigned users with:
  - User name
  - User email
  - `Remove` button per user
- Clicking `Remove` unassigns that user from the selected role and updates the list in-place.
- Admin safety guard: the system blocks removing an admin role if it would leave zero admins in the platform.

## API

- Added endpoint: `DELETE /api/admin/roles/:roleId/users/:userId`
  - Requires authenticated session.
  - Removes the `userRole` assignment for the role/user pair.
  - Returns `404` if assignment does not exist.
  - Returns `200` on success.

## Notes

- If the removed assignment is an `ADMIN` role and the user no longer has any other `ADMIN` assignment, the user's base `user.role` is set to `user`.
