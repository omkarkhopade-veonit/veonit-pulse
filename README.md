# VeonIT Pulse

VeonIT's internal Employee & HR Management Portal follows the VeonIT Pulse Final PRD v3.0 and the approved Express 5 framework revision. Phase 1, Step 2 provides local Admin and Employee preview dashboards, a workspace selector and a live development status page.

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

The planned frontend adds TanStack Query and Table, React Hook Form, Zod, Recharts, FullCalendar and date-fns. Subsequent phases add Zod request validation, Cloudflare Access email OTP with jose, scoped authorization, D1 with Drizzle ORM/Kit and SQL migrations, private R2, and scheduled Workers. Planned tooling includes ESLint, Prettier, Vitest, Playwright, GitHub and GitHub Actions.

The current screen uses provisional colors. Step 2 installed Tailwind CSS 4.3.5, the matching Vite plugin, shadcn 4.24.1 (Radix Nova), Lucide React 1.89.0 and React Router 8.5.4. Identity, employee data, business workflows and deployment require later milestones. Use synthetic data only. Keep credentials in ignored local environment files. Production rollout requires explicit approval.

## Frontend preview

Open / to choose a workspace or /dev/status to check Express. Dashboard numbers and employee scenarios are synthetic. Workspace selection changes the preview only. Real authorization belongs on the server.

See [frontend architecture](docs/FRONTEND_ARCHITECTURE.md), [design system](docs/DESIGN_SYSTEM.md) and [review screenshots](docs/ui-review/phase-1-step-2/). With Edge installed and a local server running, run `npm run test:ui -- http://127.0.0.1:5173` using the actual port. Add `--capture` to refresh the seven screenshots. Next is Phase 1, Step 3 — Modular Project Structure and Shared Application Architecture.