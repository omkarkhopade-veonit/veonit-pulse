# Engineering instructions

Build VeonIT Pulse incrementally against PRD v3.0 and the approved Express revision. Verify the current milestone and obtain direction before starting the next. Keep the portal local until explicitly approved for deployment.

- Maintain a modular monolith with React, Vite and strict TypeScript. Keep browser code in src/ and Worker code in worker/. Use same-origin /api/v1 endpoints and Express 5 on Cloudflare Workers with the official cloudflare:node httpServerHandler adapter.
- Use only Node APIs supported by the pinned compatibility date and flags. Regenerate Wrangler types after configuration changes. Test in the Workers runtime. Preserve separate browser and runtime types, generated declarations and the npm lockfile.
- Follow the planned stack in README.md. Install dependencies when needed by the approved milestone. Use focused routes, services and repositories as the application grows. Keep names clear and avoid empty modules, unsafe type assertions and sensitive logging.
- Design two workspaces, Admin and Employee. Reporting Managers and Leadership hold scoped internal permissions. Timesheet approval belongs to authorized internal RMs. Leave approval belongs to assigned RMs or authorized Leadership. Prohibit external customer access, approval links and public employee data.
- Preserve date-effective assignment history and relieve the active assignment before reassignment. Use the approved calendar and timesheet policies in PRD v3.0. Resolve outstanding policy decisions with stakeholders.
- Future identity uses Access OTP and signed JWT verification with jose. Enforce active internal identity and role, record and field permissions server-side. Evaluate D1 and hosted MySQL in Step 5; use approved versioned migrations and private R2 storage. Use synthetic data during development.
- Run type generation, strict type checks, configured lint, applicable tests, audit and build. Smoke-test the frontend and API in both dev and built preview, including errors and deep links. Record results and limitations in docs/DEVELOPMENT_PROGRESS.md.
- Never commit credentials or sensitive data. Obtain explicit authorization for commits, pushes, infrastructure provisioning and production deployment.

## Frontend foundation
Use the existing Tailwind v4 Vite plugin, CSS-first tokens, shadcn Radix Nova components, Lucide icons and React Router SPA. Keep workspace routes and navigation metadata aligned. Use synthetic scenarios only. Store the theme preference alone. Verify the local development and built preview with the Edge smoke suite, both themes, keyboard navigation and mobile layouts. See docs/DESIGN_SYSTEM.md and docs/FRONTEND_ARCHITECTURE.md before changing the shell.

Develop only on develop. Never develop directly on main or qa. Follow the 11 December change register. Prohibit ordinary workspace selection, employee classification switching, public signup and external accounts. Keep synthetic previews explicitly opted into local development. Production must fail closed until server-verified identity is implemented.
