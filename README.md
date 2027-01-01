# Pathways Connect

Pathways Connect is a student request intake page and a private operations console for coordinating career and education support.

## What is included

- Public student request form with schema validation, success reference, and failure state.
- Staff sign-in, secure sessions, first-login password change, and admin-only account creation.
- Staff request search, filters, pagination, status dashboard, advisor assignment, and activity timeline.
- Student status tracking with a reference ID and CSV export of filtered requests.
- Admin-initiated password resets and password visibility controls.
- Server-enforced status transitions (`new → contacted → matched → closed`) and immutable closed requests.
- PostgreSQL schema/migration, RLS policies, sample advisors/requests, and status/assignment rule tests.
- Responsive black-and-white interface with a persistent light/dark toggle.
- Loading feedback for navigation and common actions, with visible errors and retry options where available.

For interview explanations and a step-by-step deployment guide, see [INTERVIEW_AND_DEPLOYMENT.md](./INTERVIEW_AND_DEPLOYMENT.md).

Students do not need an account. There is no public employee/admin registration and no employer portal in this version. Employer/talent matching is one of the student request categories. Staff accounts are created by an administrator.

## Local setup

Requirements: Node.js 20.9 or newer and npm. The `db:*` scripts read `.env.local` automatically; a `DATABASE_URL` already set in your terminal takes precedence.

1. Create a Neon PostgreSQL database and copy its connection string.
2. Copy `.env.example` to `.env.local` and set **only** `DATABASE_URL` to the Neon connection string. Keep it server-side; never add it to a `NEXT_PUBLIC_*` variable or commit it.
3. Install and initialize:

   ```sh
   npm install
   npm run db:migrate
   npm run db:seed
   npm run db:bootstrap-admin
   npm run dev
   ```

4. Open `http://localhost:3000`. The bootstrap command securely prompts for the first admin email, name, and a new strong password (the password is not echoed in the terminal). Admins can add employee or admin accounts from **Staff accounts**. Their randomly generated temporary password is shown once; staff must set a new password at first sign-in.

If a database has already been migrated, `db:migrate` safely reports that it is up to date. The sample seed script is idempotent.

After updating an existing installation, run `npm run db:migrate` to apply new migrations. Students can check their status at `/track` using their reference ID. Anyone with that ID can see the status, so it must be kept private; no other request details are returned. This is not identity verification, and the tracking endpoint has no rate limiting.

Staff who forget their password must contact an administrator. Under **Staff accounts**, an admin can reset another active account and share its one-time temporary password privately. Resetting signs out existing sessions and requires a password change on the next sign-in. An administrator cannot reset their own account.

In the request dashboard, apply filters before selecting **Download CSV**. The download includes every matching request, not just the current page; treat the file as confidential student data.

## Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | The single server-only Neon PostgreSQL connection string used by the app and setup scripts. |

Use a Neon connection string with TLS enabled. Configure the same value in the hosting provider’s server environment; do not expose it to browsers. The app does not need a separate auth provider or session-signing URL: session tokens are cryptographically random, stored as hashes in PostgreSQL, and sent only in an HTTP-only cookie.

## Architecture

- Next.js App Router with TypeScript; React Hook Form and Zod validate student input in the browser, and the same schema is enforced by the API.
- PostgreSQL via `pg`. SQL migrations live in `db/migrations`; bootstrap and sample data scripts live in `scripts`.
- Server routes own all database access. Staff API routes verify the database-backed session and role on every call; role, identity, status, and assignment supplied by the browser are never trusted.
- Passwords use bcrypt hashes. Staff sessions use opaque random tokens, SHA-256 token hashes in the database, expiration, `HttpOnly`, `SameSite=Lax`, and `Secure` cookies in production.

## Access control and RLS

All staff, request, advisor, assignment, and activity tables have PostgreSQL row-level security enabled and forced. Policies grant the public submission actor insert access only when the inserted status is `new`. A separate tracking actor can read the row matching the supplied reference ID; the tracking API returns only its status.

For staff requests, the server first verifies the session, then sets transaction-local staff ID and role values before issuing parameterized SQL. RLS permits staff reads/writes only for authenticated admin/employee contexts; staff-account creation is admin-only in both the API and database policy. The status/assignment handler locks the request row, checks the transition and advisor state server-side, then records all changes in the same transaction. Neon's owner role bypasses row security, so every app transaction first runs `SET LOCAL ROLE pathways_app`, a restricted role created by migration `002`. The setup scripts run as the owner. Keep the Neon credential private.

The initial-admin command uses a narrowly scoped transaction actor and refuses to bootstrap if an account already exists. The command should be run only by a trusted operator.

## Tests and checks

```sh
npm test
npm run build
```

Tests cover allowed and forbidden status transitions, active-provider requirements, closed/matched assignment rules, and CSV escaping.

## Deploy to Vercel

1. Push this project to your own Git repository.
2. Import it into Vercel and set the one `DATABASE_URL` environment variable for Production (and Preview only if you intend preview deployments to use that database).
3. Run `npm run db:migrate`, `npm run db:seed`, and `npm run db:bootstrap-admin` from a trusted local terminal pointed at the same Neon database.
4. Deploy and verify `/request`, `/login`, and the protected `/console` route.

This workspace does not contain a connected Vercel account or repository remote, so a live deployment URL and walkthrough recording still need to be created by the project owner. Do not use shared demo passwords in production; bootstrap with a new strong password and share one-time staff passwords only through a private channel.

## Known limitations

- Email invitations/notifications, self-service password recovery, employer accounts, provider self-service, rate limiting, and automated duplicate detection are not included.
- Advisors are sample seed records; update them with real, consented staff data before using real student requests.
- The default UI is English; English/Hindi is captured as a student preference, but Hindi UI translations are not included.
- Request deletion and account disabling are deliberately not exposed in the console.
- Capture and link the requested 3–5 minute product walkthrough before final submission.
