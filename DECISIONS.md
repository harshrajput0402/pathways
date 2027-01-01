# Technical Decisions — Pathways Connect

## Framework and database

Next.js App Router with TypeScript keeps the UI and server routes in one project, reducing deployment and integration overhead. Neon PostgreSQL provides relational constraints, transactions and database-level access policies. Using `pg` and SQL migrations makes RLS and transaction behavior explicit, at the cost of writing SQL manually.

## Authentication and authorization

Database-backed opaque sessions avoid a separate authentication provider. Passwords are bcrypt-hashed and session tokens are stored as SHA-256 hashes. Staff accounts are admin-created, with mandatory first-login password changes. The trade-off is that the application must maintain its own session and password-management logic; self-service recovery is not included.

## Database access

Application transactions switch to the restricted `pathways_app` role rather than relying on the Neon owner role, which bypasses RLS. Session verification and transaction-local staff context support database policies alongside API authorization. The public tracking actor is limited to the matching reference, with only status returned by the API. Possession of the reference is not identity verification.

## Request lifecycle and auditing

Requests follow `new → contacted → matched → closed`. Closed requests are immutable with respect to status and assignment. Server-side validation, row locking and transactional audit writes protect workflow consistency. Seeded advisors represent providers in the assignment's terminology.

## Scope and trade-offs

Prioritized public intake, staff operations, access control and workflow rules. Added status counts, CSV export, reference tracking and light/dark mode. Students do not require accounts; staff registration is private. Employer matching is a service category, not a separate employer portal.

Skipped or not included: duplicate detection, provider ranking, rate limiting/bot protection, calendar view, email notifications, self-service password recovery, employer/provider portals and Hindi UI translations. Rate limiting and stronger tracking access are priorities before public production use.

## AI-tool usage

AI assistance (ChatGPT) was used for project development guidance, documentation and walkthrough preparation. [Confirm and expand this disclosure with the actual coding, debugging, generation and review tasks performed using AI, and list any other tools used.]

## Time spent

[Replace with actual total hours and, optionally, a breakdown of implementation, testing, debugging and documentation.]

## Verification and delivery

[Record actual results of `npm test`, `npm run build`, manual workflow and RLS checks, and deployment status. Do not claim checks passed unless performed.]
