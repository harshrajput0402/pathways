# Decisions

- **Product interpretation:** Adapted the take-home’s public request/operations workflow to the supplied Pathways Connect vision. The public user is a student; requests cover career guidance, education planning, international pathways, skills development, employer/talent matching, and other support. Seeded providers represent career advisors/mentors. Employer accounts and a separate employer workflow are outside this first version.
- **Account access:** Students submit requests without an account. Employees and admins sign in; only admins can create either role. No public staff registration exists. New staff get a one-time generated temporary password and must change it before entering the console.
- **First administrator:** A one-time local CLI bootstrap prompts for a new admin email, name, and password. Credentials are not hardcoded or seeded. The bootstrap refuses to run once any account exists.
- **Database configuration:** One server-only `DATABASE_URL` points to Neon PostgreSQL. SQL migrations, foreign keys, indexes, checks, and forced RLS are kept in the repository.
- **Authorization:** Server routes perform authentication and role checks on every request. Transaction-local context is used by PostgreSQL RLS policies; public database access is never exposed. Status and assignment checks run under a row lock and audit events are written in the same transaction.
- **UI:** Minimal monochrome styling, light mode initially, and a saved user-selectable dark mode. No component framework was added so the project remains small and easy to explain.
- **Validation:** Zod schema shared by the client and request API; status transitions and advisor assignment policy have focused Vitest tests.
- **AI disclosure:** AI assistance (Copilot SDK in VS Code) was used to scaffold and implement this project. The developer should review and be prepared to explain the code before submission.
- **Time spent:** Record actual active development time here before delivering the take-home; it cannot be reliably inferred from generated files.
- **Not completed in this workspace:** Live Vercel deployment and the requested walkthrough recording require the owner’s hosting/repository access and have not been claimed as complete.
