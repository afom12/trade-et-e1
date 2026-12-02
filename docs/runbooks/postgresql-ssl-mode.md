# PostgreSQL SSL mode

Hosted PostgreSQL connection strings must set `sslmode=verify-full` explicitly
when strict certificate and hostname verification is intended. This preserves
the behavior that node-postgres 8 applies to the deprecated `prefer`, `require`,
and `verify-ca` aliases and avoids the compatibility warning introduced before
node-postgres 9.

- Keep the pooled URL in `DATABASE_URL` for application runtime traffic.
- Keep the direct URL in `DIRECT_URL` for Prisma CLI and migrations.
- Update both local and deployment environment variables to use
  `sslmode=verify-full`.
- If libpq-compatible `sslmode=require` behavior is deliberately required, set
  `uselibpqcompat=true&sslmode=require` instead and review the weaker certificate
  verification guarantee before deployment.

The application normalizes legacy aliases in `DATABASE_URL` to `verify-full` at
runtime. Environment variables should still be updated so Prisma CLI and other
database scripts receive the explicit mode as well.

Project `dev`, `build`, and `start` commands remove an inherited
`NODE_TLS_REJECT_UNAUTHORIZED=0` value before launching Next.js. Test database
commands do the same. Do not use that global Node override to work around a
certificate problem; correct the connection URL or trust store instead.
