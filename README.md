# VeonIT Pulse

VeonIT's internal Employee & HR Management Portal follows the VeonIT Pulse Final PRD v3.0 and the approved Express 5 framework revision. Phase 1, Step 3 provides a single employee login entry and isolated synthetic dashboard previews.

## Local development

Use Node.js 24 LTS, npm and Git. From this directory, install with `npm ci`. Run `npm run dev` and open the loopback URL printed by Vite. No account or secrets are needed. Keep both development and preview bound to loopback.

| Command | Purpose |
| --- | --- |
| npm run cf-typegen | Regenerate Worker environment and runtime declarations after configuration changes |
| npm run typecheck | Check browser, tooling and Worker TypeScript projects |
| npm run lint | Run the scaffold's Oxlint configuration |
| npm run build | Type-check and generate client and Worker outputs |
| npm run preview | Serve the last build locally |
| npm audit | Review installed dependency advisories |

## Architecture and layout

A single modular monolith serves a React SPA and same-origin REST API. Vite's Cloudflare plugin runs the Worker locally. Cloudflare routes /api and /api/* to Express first. Other navigations use SPA asset fallback. Express listens on the adapter's internal port 3000. The browser uses the Vite origin.

- src/ contains the browser entry, status screen and responsive CSS.
- worker/index.ts defines Express middleware, health, error responses and the Cloudflare HTTP adapter.
- public/ contains scaffold static assets.
- wrangler.jsonc, vite.config.ts and tsconfig*.json configure routing, bundling and runtime-specific types.
- worker-configuration.d.ts is generated and belongs in Git alongside package-lock.json.
- docs/DEVELOPMENT_PROGRESS.md records verified milestones.

GET /api/v1/health returns 200 JSON with success, message, application, version, framework, runtime and an ISO timestamp. The response uses Cache-Control: no-store. A failed request or unexpected payload produces an unavailable status. D1 displays Not Configured.

## Roadmap and security

The planned frontend adds TanStack Query and Table, React Hook Form, Zod, Recharts, FullCalendar and date-fns. Subsequent phases add Zod request validation, Cloudflare Access email OTP with jose, scoped authorization, a database selected after the D1 versus hosted MySQL evaluation, private R2, and scheduled Workers. Planned tooling includes ESLint, Prettier, Vitest, Playwright, GitHub and GitHub Actions.

The current screen uses provisional colors. Step 2 installed Tailwind CSS 4.3.5, the matching Vite plugin, shadcn 4.24.1 (Radix Nova), Lucide React 1.89.0 and React Router 8.5.4. Identity, employee data, business workflows and deployment require later milestones. Use synthetic data only. Keep credentials in ignored local environment files. Production rollout requires explicit approval.

## Local preview and verification

Open / or /login for employee sign-in guidance. Live authentication is pending. For synthetic dashboards explicitly set $env:VITE_PULSE_PREVIEW='1' in PowerShell before starting Vite on loopback, then open /dev/preview. Only this local mode exposes /dev/status. See [testing](docs/TESTING_STRATEGY.md), [architecture](docs/BACKEND_ARCHITECTURE.md), and the [stakeholder change register](docs/requirements/STAKEHOLDER_REVIEW_2026-12-11.md).

## Local persisted MVP checkpoint
See [running instructions](docs/LOCAL_MVP.md) and [verified coverage](docs/REQUIREMENTS_COVERAGE.md).

For the Step 5 local document-release and directory checkpoint, see [development progress](docs/DEVELOPMENT_PROGRESS.md) and [QA handoff](docs/QA_HANDOFF.md).
