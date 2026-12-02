# Database connection pool latency

## Symptom
Admin pages (for example Package Manager) take several seconds to load after a short pause, then feel fast on immediate repeat clicks.

## Cause
The Neon database is in `us-east-1`. From Ethiopia, one database round trip takes about 200–500 ms, and opening a new TLS connection takes several seconds. `pg` closes idle pooled connections after 10 seconds by default, so most requests after a pause had to reconnect first.

## Configuration
`lib/prisma.ts` configures the `PrismaPg` pool with `idleTimeoutMillis: 300000` (5 minutes) and `keepAlive: true`, so pooled connections stay warm between admin clicks. `DATABASE_URL` must remain the pooled (`-pooler`) Neon URL.

## Measurements (2026-10-20, dev machine → Neon us-east-1, 8 parallel `SELECT 1`)
| Situation | Before | After |
| --- | --- | --- |
| Warm pool | ~540 ms | ~205 ms |
| After 12 s idle | ~7900 ms | ~570 ms |
| After 30 s idle | (reconnect) | ~860 ms |

## Further options
- Run the production app server in the same region as the database (for example Vercel `iad1` with Neon `us-east-1`). Round trips then take a few milliseconds.
- Or move the Neon project to a region nearer to the users and the server.
