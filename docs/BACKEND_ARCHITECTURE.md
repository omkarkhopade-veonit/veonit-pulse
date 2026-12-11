# Worker architecture

worker/index.ts owns the internal HTTP listener and Cloudflare adapter. worker/app.ts exports a testable Express factory, operational configuration and middleware ordering. The factory adds per-request context and response headers before parsing JSON. The versioned router in worker/modules/health.ts calls a pure timestamped health service. Unmatched requests flow to centralized errors in worker/middleware/errors.ts.

Shared Zod schemas in shared/contracts.ts are runtime-neutral. New controllers can validate body, params and query together and consume res.locals.validated. Services should accept domain inputs independently of Express. Add repositories when persistence exists. The sole application API is health.

Completion logs contain the generated ID, method, fixed route label, status, duration, local environment and optional safe code. No raw URL, payload, identity, header or exception serialization. Future environments need explicit environment labels, Access JWT verification, account status and scoped permissions, origin/CSRF protections, rate limiting, private storage and scanning, audit and production monitoring.
