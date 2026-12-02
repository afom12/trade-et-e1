# Subscription Reminder Cron

Sends "your package is expiring" emails for both package systems:

- **Package Manager** packages (`new_pkg_subscriptions`): the email's
  **Renew Package Now** button opens the seller's Packages page for that
  company and marketplace (`/mydashboard/seller/packages?companyId=…&marketplace=…`).
  Signed-out sellers are sent to sign-in and brought back to that page.
- **Legacy service packages** (`user_subscriptions`): the button opens the
  public `/packages` catalog.

## Schedule

`vercel.json` runs the job daily at 06:00 UTC (09:00 Addis Ababa):

```http
GET /api/cron/subscription-reminders
Authorization: Bearer <CRON_SECRET>
```

Vercel sends the `Authorization` header automatically when `CRON_SECRET` is set
on the project. Without `CRON_SECRET` every call is rejected with 401. Apply the
`20261028090000_add_new_pkg_reminder_deliveries` migration before the schedule
runs against a database.

Before 2026-10-28 the job existed but was never scheduled, so no reminders had
been sent by either system.

## Who gets a reminder

A package is reminded when it is running now (`ACTIVE`, started), ends within
30 days, and reaches a 30-, 7-, 1- or 0-day milestone. Each milestone is sent at
most once. Package Manager packages are skipped when:

- they have no end date (free plans);
- another ACTIVE package of the same company, with a later end date, covers all
  of their marketplaces (an already purchased renewal or upgrade). A free plan
  with no end date does not count, so a paid package's holder is still reminded;
- they are pending, cancelled, replaced or a scheduled renewal not yet started.

The email goes to the user who bought the package.

## Delivery records

A durable claim row prevents repeated or concurrent calls from duplicating
delivery: `subscription_reminder_deliveries` for legacy packages and
`new_pkg_reminder_deliveries` for Package Manager packages. Failed email
delivery removes its claim so a later run can retry.

## Monitoring

The response contains aggregate counts only: `subscriptionsChecked`,
`remindersSent`, `remindersSkipped`, `remindersFailed`, and the same counts per
system under `bySystem.legacy` and `bySystem.packageManager`. Monitor
`remindersFailed` and email logs.

## Non-production

Staging and local environments must set `EMAIL_DELIVERY=disabled` or
`EMAIL_REDIRECT_TO=<team inbox>` so reminders never reach real sellers from a
development database.

The same authorized run removes expired public API rate-limit buckets. This
cleanup never changes active counters.
