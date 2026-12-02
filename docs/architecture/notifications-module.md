# Notifications module

In-app notifications (the header bell) live in one feature module: `features/notifications/`.

| Path | Side | Purpose |
| --- | --- | --- |
| `components/notification-bell.tsx` | client | Bell button and dropdown; closes and navigates when a linked item is clicked |
| `hooks/use-notifications.ts` | client | Polls the feed every 30s, handles optimistic mark-read and mark-all-read |
| `server/notify.ts` | server | Send API used by other features: `createNotification`, `notifyCompanyMembers`, `createAdminNotifications`, `notifyAdmins`, `adminNotificationRecord` |
| `server/feed.ts` | server | Feed queries: `getNotificationFeed`, `parseFeedLimit`, `markNotificationRead`, `markAllNotificationsRead` |

`app/api/notifications/*` routes are thin HTTP wrappers: auth check, then a call into `server/feed.ts`.

## Rules
- Other features send notifications only through `server/notify.ts`; they never write `prisma.notification` directly.
- Client code imports only `components/` and `hooks/`. Never import `server/` from a client component, because it pulls in Prisma.
- Domain-specific notification content stays in its own domain. Package request alerts (title, link, event key and recovery of missing alerts) live in `lib/new-pkgcontroller/request-notifications.ts`. The feed route calls that package code; the notifications module itself has no package logic.

## Data
Uses the existing `Notification` model and `NotificationType` enum. This refactor moved code only: no schema change, no migration, and no data impact.
