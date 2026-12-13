# Workforce API

GET /api/v1/health is public. The routes below use /api/v1/workforce. Errors carry HTTP status and request correlation where supported. The active employee and grants are resolved server-side.

| Resource | Operations |
|---|---|
| Account | GET /session for login routing, GET /me for the active employee |
| Employees and organization | Admin GET/POST /employees, PATCH /employees/:id, GET/POST /departments, POST /administration/locations |
| Reports | Admin GET /administration for locations, recent audit events, annual leave and weekly time totals. GET /overview returns personal tasks and activity plus authorized Admin metrics |
| Operations | GET /operations/my-allocations, GET /operations/reporting-history. Admin GET /operations, POST /operations/customers, /projects, /archive, /assign, /relieve, /reporting-manager and /timesheet-policy under /operations |
| Onboarding | GET /onboarding, PUT /onboarding/contact, POST /onboarding/notifications/:id/read. Admin POST /onboarding/tasks and /tasks/:id/verify, GET/POST /onboarding/templates, POST /onboarding/templates/:id/retire, GET /onboarding/invitations and local POST /onboarding/invitations/:id/capture |
| Documents | GET /documents, POST /documents/upload/:category, GET /documents/:id/download. Admin POST /documents/category and /documents/required. Reviewer POST /documents/:id/correction |
| Leave | GET /leave?year=YYYY, POST /leave, POST /leave/:id/decision. Admin POST /leave/calendar, /leave/holiday and /leave/grant |
| Timesheets | GET/POST /time, POST /time/:id/decision |
| Publications | GET /publications, GET /publications/:id/download, POST /publications/:id/read. Admin GET /publications/manage, POST /publications, PUT /publications/:id with If-Match, POST /publications/:id/state |

Examples of validated payloads, successful transitions and rejected requests are in scripts/check-workflows.mjs.
