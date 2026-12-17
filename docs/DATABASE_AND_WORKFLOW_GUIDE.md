# Follow one employee from the form to disk

Run PowerShell in D:\VeonIT\veonit-pulse. D1 stores structured rows. Private R2 stores file bytes separately. Wrangler exposes them to the Worker as DB and DOCUMENTS in wrangler.jsonc. These names describe bindings, not credentials. vite.config.ts chooses the local storage folder.

| Mode | Local folder | Inspection argument |
|---|---|---|
| demo on 5280 | .wrangler/pulse-demo | demo |
| lifecycle on 5281 | .wrangler/pulse-lifecycle | qa |
| normal development | .wrangler/state | dev |

Under each folder look in v3/d1/miniflare-D1DatabaseObject for a hash-named .sqlite file. Leave its companion files intact. R2 state appears under v3/r2 when used. File names inside storage are implementation details. Inspect metadata through the helper or the authorized UI. Never publish the storage folder or .dev.vars. Production bindings would point at separate hosted resources. These commands neither contact them nor synchronize local changes.

## What happens on Save

React sends same-origin JSON to /api/v1/workforce. Express routes in worker/modules/workforce.ts verify identity, active employment and role grants. The browser cannot grant itself privileges. worker/db/schema.ts maps TypeScript fields to tables for Drizzle reads such as employee and role lookups. Numbered migrations define the full SQL schema, including later columns and views used by prepared SQL statements. A view computes a result from saved rows each time it is read.

| Route under the prefix | Worker module and storage |
|---|---|
| GET /employees/choices | directory.ts resolves labels from departments, locations, employees with role_grants, customers and projects. A foreign key points at another row. Choosing Pune saves locations.id in employees.locationId. The server checks availability again. |
| POST /employees | directory.ts writes employees (number, name, email, departmentId, locationId, joined_on, designation, management, specialty), optional employee_contacts.phone, reporting_lines.employee_id and manager_id, role_grants, invitations and audit_events with employee.created as a batch. No external mail. |
| GET /employees and /employees/:id/context | directory.ts reads workforce_directory and related profile history, with restricted document information. Search by the business number. |
| PATCH /employees/:id | directory.ts updates employment details and contact revision or sets active to 0 with inactive_reason. Check employee.updated and employee.deactivated. A stale edit or unresolved dependency requires a reload and review. |
| POST /operations/assign and /operations/relieve | allocations.ts inserts assignments with employeeId, projectId, managerId and start, then sets the inclusive end on relief. Check allocation.assigned and allocation.relieved. The organizational manager in reporting_lines remains separate. |
| GET /employees/summary and /overview | directory.ts reads workforce_directory and monthly_missing_weeks from migration 0031. overview.ts provides the signed employee's own information. |
| /leave and /time | leave.ts and time.ts use leave_requests, pto_grants and timesheets. Available paid leave is derived, including reservations for pending paid requests. |
| /onboarding and /documents | onboarding.ts and documents.ts use onboarding_items, employee_documents and the document_requirements_status view. A version has metadata and a private object. Quarantine and review still apply. |

Use audit_events.subject_id to connect actions to the employee, actor_id for the operator and request_id for tracing. The audit command below shows employee-linked events only. System events such as grant changes are separate in system_audit_events.

## Read-only inspection

These 16 queries were run locally. scripts/inspect-pulse.mjs uses Node's read-only SQLite connection and a fixed query list, with at most 100 rows per query. Use a recent Node with node:sqlite. Replace demo with qa for the signed lifecycle run. A missing database means the selected store has not been initialized or is ambiguous. Check the mode before seeding. Empty version results are normal before uploads.

~~~powershell
Set-Location D:\VeonIT\veonit-pulse
node scripts/inspect-pulse.mjs demo workforce
node scripts/inspect-pulse.mjs demo employees
node scripts/inspect-pulse.mjs demo departments
node scripts/inspect-pulse.mjs demo locations
node scripts/inspect-pulse.mjs demo managers
node scripts/inspect-pulse.mjs demo customers
node scripts/inspect-pulse.mjs demo projects
node scripts/inspect-pulse.mjs demo allocations
node scripts/inspect-pulse.mjs demo leave
node scripts/inspect-pulse.mjs demo balances
node scripts/inspect-pulse.mjs demo timesheets
node scripts/inspect-pulse.mjs demo pending
node scripts/inspect-pulse.mjs demo onboarding
node scripts/inspect-pulse.mjs demo documents
node scripts/inspect-pulse.mjs demo versions
node scripts/inspect-pulse.mjs demo audit
~~~

After creating a person, note the employee number, refresh Employees, search again and compare employees and audit. After editing, confirm designation in employees and phone under View. After relief, inspect both dates in allocations. To check restart persistence, stop your server with Ctrl+C, rerun npm.cmd run demo in the same folder without reseeding, relaunch Admin and repeat the lookup. The browser session expires independently of stored records.

Deactivation blocks subsequent authenticated access and removes the person from active totals. History remains available to authorized users. Archiving a master record retires it for future selection. Permanent deletion would erase information and is outside this workflow. Never delete database files to prepare a demonstration.
