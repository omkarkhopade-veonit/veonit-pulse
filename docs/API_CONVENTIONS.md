# API conventions

GET /api/v1/health returns the existing flat success envelope, Express.js and Cloudflare Workers identifiers and ISO timestamp. All API responses use no-store, nosniff and a server-generated X-Request-ID. There is no wildcard CORS. The 16 KiB JSON limit applies before route dispatch.

Errors retain success:false and the safe error string, with a stable code and requestId. Statuses include 400 INVALID_JSON or VALIDATION_FAILED, 413 BODY_TOO_LARGE, 415 UNSUPPORTED_ENCODING, 404 NOT_FOUND and 500 INTERNAL_ERROR. Client code in src/lib/api-client.ts validates health, captures correlation for HTTP failures and passes AbortSignal. Never return raw parser errors or expose test-only failure routes.
