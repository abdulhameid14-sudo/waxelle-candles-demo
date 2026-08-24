# Waxelle Candles — backend

Node 20+/TypeScript backend for Waxelle Candles: Fastify + Zod, Prisma/PostgreSQL,
session-cookie admin auth, guest checkout, pg-boss email jobs.

## Setup (local Postgres — fastest path)

Requires a Postgres 16 server already running locally (e.g. `brew services start postgresql@16`).

```bash
cp .env.example .env               # then set DATABASE_URL/TEST_DATABASE_URL to your PG user
createdb waxelle_dev && createdb waxelle_test
npm install
npx prisma migrate deploy && npm run seed
npm run dev
```

The API listens on `http://localhost:4000`. Log in as the seeded admin with the
`ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env` (defaults: `mahy@waxelle.com` /
`waxelle-admin-dev`).

## Setup (Docker — Postgres + MinIO)

If you'd rather not run Postgres locally, `docker-compose.yml` brings up Postgres 16
and MinIO (S3-compatible object storage):

```bash
docker compose up -d
cp .env.example .env   # set DATABASE_URL to postgresql://waxelle:waxelle@localhost:5432/waxelle_dev
npm install && npx prisma migrate deploy && npm run seed && npm run dev
```

Note: `STORAGE_DRIVER` still defaults to `local` (writes to `./uploads`) — the S3/MinIO
storage adapter is stubbed in `src/shared/storage.ts` for production use, not wired to
MinIO by default in dev.

## Scripts

| Command                | Does |
|-------------------------|------|
| `npm run dev`           | Start the API with hot reload |
| `npm run seed`          | Seed products, collections, customers, orders, discounts, reviews, admin user |
| `npm test`              | Run the Vitest + Supertest integration suite against `TEST_DATABASE_URL` |
| `npm run build` / `start` | Production build + run |
| `npm run prisma:studio` | Browse the database |

## Before deploying

- [ ] `NODE_ENV=production` is actually set in the deploy environment. The
      admin session cookie's `Secure` flag (`src/shared/auth.ts`,
      `sessionCookieOptions()`) is gated on this — correct code, but silent
      if `NODE_ENV` is wrong: the cookie would ship without `Secure` over
      plain HTTP with no error or warning anywhere. Verify after deploying
      with `curl -i` on `/api/admin/login` and check the `Set-Cookie`
      header includes `Secure`.
- [ ] `SESSION_SECRET` is a real random value (`openssl rand -hex 32`), not
      the `.env.example` default.
- [ ] `CORS_ORIGIN` points at the real production frontend origin.
- [ ] `MAIL_DRIVER` is set to `resend` (or your real provider) with a valid
      API key — `console` (the dev default) only logs emails to stdout.

## Structure

```
src/modules/<domain>/   routes → service (business rules) → Prisma
src/shared/             money, http envelopes, storage, mailer, audit log, auth
src/jobs/               pg-boss queue + email/low-stock workers
prisma/                 schema, migrations, seed
tests/                  Vitest + Supertest integration tests
```

Money is stored as integer piastres everywhere (EGP 320 = `32000`). All admin writes
are recorded in `AuditLog`. See `waxelle-backend-prompt.md` in the design project for
the full business-rule spec this implements.
