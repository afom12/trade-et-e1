# Subscription Reminder Cron

Set a strong `CRON_SECRET` and invoke the daily job with:

```http
GET /api/cron/subscription-reminders
Authorization: Bearer <CRON_SECRET>
```

The job considers active subscriptions ending within 30 days and sends at most
one reminder for each 30-, 7-, 1-, and 0-day milestone. A durable
`subscription_reminder_deliveries` claim prevents repeated or concurrent calls
from duplicating delivery. Failed email delivery removes its claim so a later
run can retry.

The response contains aggregate counts only. Monitor `remindersFailed` and email
logs, and apply Prisma migrations before enabling the schedule.

The same authorized run removes expired public API rate-limit buckets. This
cleanup never changes active counters.
