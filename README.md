# Pathways Connect

A student request intake application and private staff operations console for coordinating career and education support. Built for the Request Intake & Ops Console full-stack developer take-home assignment.

## Submission links

- Repository: **[Github](https://github.com/harshrajput0402/pathways)**
- Live deployment: **[Live](https://pathways-henna.vercel.app)**
- [Video walkthrough](https://drive.google.com/file/d/1QQJMsEOkmEidfKWpqMwmay7H1A7TUvXW/view?usp=sharing)

## Features

- Public student request form with client/server schema validation, reference ID and error feedback.
- Staff authentication, secure sessions, mandatory first-login password change, admin-only account creation and admin-initiated password resets.
- Request dashboard with status counts, search, filters, pagination, advisor assignment and activity timeline.
- Student status tracking by reference ID and CSV export of filtered requests.
- Server-enforced lifecycle: `new → contacted → matched → closed`; closed requests cannot be reopened or reassigned.
- PostgreSQL migrations, row-level security (RLS), sample advisors and requests, and rule tests.
- Responsive black-and-white UI, persistent light/dark mode, password visibility controls, loading and error feedback.

Students do not need accounts. There is no public staff registration or employer portal. Employer/talent matching is a request category.

## Technology and architecture

Next.js App Router, TypeScript, React Hook Form, Zod, Neon PostgreSQL, `pg` and bcrypt. Server routes own database access. SQL migrations are in `db/migrations`; setup and seed scripts are in `scripts`.

## Local setup

Requirements: Node.js 20.9+ and npm.

1. Create a Neon PostgreSQL database and obtain its TLS-enabled connection string.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL` to the connection string. Never commit it or expose it through a `NEXT_PUBLIC_*` variable.
3. Run:

```sh
npm install
npm run db:migrate
npm run db:seed
npm run db:bootstrap-admin
npm run dev
```

4. Open http://localhost:3000. The bootstrap command prompts for the initial admin email, name and strong password. It refuses to run if an account already exists.

The database scripts load `.env.local` automatically; an existing terminal `DATABASE_URL` takes precedence. Migrations can be rerun safely and the sample seed is idempotent.

| Environment variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Single server-only Neon PostgreSQL connection string for the application and setup scripts. |

## Application usage

- `/request`: submit a student request without logging in.
- `/track`: check status using the reference ID. Keep this ID private; it is not identity verification.
- `/login`: staff sign-in.
- `/console`: authenticated staff console.

Admins create staff accounts and privately share the temporary password shown once. Staff must change it at first login. Admins can reset another active account, invalidating its sessions; they cannot reset their own account. Apply dashboard filters before downloading CSV; the export includes all matching requests, not just the current page. Treat exports as confidential.

## Access control and security

Passwords are bcrypt-hashed. Sessions use random opaque tokens with SHA-256 hashes stored in PostgreSQL, expiration and HttpOnly, SameSite=Lax cookies (Secure in production). Staff APIs verify sessions and roles on every call and do not trust browser-supplied identity, role, status or assignment.

RLS is enabled and forced on staff, request, advisor, assignment and activity tables. Public submission can insert only new requests. A separate tracking actor can read the matching reference row; the API returns only status. Staff transactions set transaction-local identity and role after session verification. Admin-only account creation is enforced in API and database policy.

Because the Neon owner bypasses RLS, application transactions use `SET LOCAL ROLE pathways_app`, created by migration `002`. Setup scripts use the owner role. The status/assignment handler locks the request row, validates rules and records changes atomically using parameterized SQL. The initial admin bootstrap uses a narrowly scoped actor.

## Tests and checks

```sh
npm test
npm run build
```

Tests cover allowed and forbidden transitions, active-provider requirements, closed/matched assignment rules and CSV escaping. Run both commands before submission.

## Deployment (Vercel)

1. Push the repository to GitHub and import it into Vercel.
2. Configure the server-only `DATABASE_URL` for production (and preview only if intended).
3. From a trusted local terminal pointed at the target database, run migrations, seed and initial-admin bootstrap using the commands above.
4. Deploy and verify `/request`, `/login`, `/track` and protected `/console`.

Do not share production credentials in the README or recording.

## Known limitations

- No email invitations/notifications, self-service password recovery, employer accounts or provider self-service.
- No rate limiting (including tracking), duplicate detection or provider ranking.
- Advisors are sample seed records; replace them with consented real data before production use.
- English UI; English/Hindi is captured as a preference, not a UI translation.
- Request deletion and account disabling are not exposed in the console.
- Reference-ID tracking is possession-based, not identity verification.

See [DECISIONS.md](DECISIONS.md) for design trade-offs and AI usage.
