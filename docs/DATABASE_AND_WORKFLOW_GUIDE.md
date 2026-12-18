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

These 18 queries were run locally. scripts/inspect-pulse.mjs uses Node's read-only SQLite connection and a fixed query list, with at most 100 rows per query. Use a recent Node with node:sqlite. Replace demo with qa for the signed lifecycle run. A missing database means the selected store has not been initialized or is ambiguous. Check the mode before seeding. Empty version results are normal before uploads.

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
node scripts/inspect-pulse.mjs demo reviews
node scripts/inspect-pulse.mjs demo journal
node scripts/inspect-pulse.mjs demo audit
~~~

After creating a person, note the employee number, refresh Employees, search again and compare employees and audit. After editing, confirm designation in employees and phone under View. After relief, inspect both dates in allocations. To check restart persistence, stop your server with Ctrl+C, rerun npm.cmd run demo in the same folder without reseeding, relaunch Admin and repeat the lookup. The browser session expires independently of stored records.

Deactivation blocks subsequent authenticated access and removes the person from active totals. History remains available to authorized users. Archiving a master record retires it for future selection. Permanent deletion would erase information and is outside this workflow. Never delete database files to prepare a demonstration.

## Step 5D · Read the workflow across tables

Use **npm.cmd run dev** for ordinary development. The standard signed regression scripts use .wrangler/state. **npm.cmd run demo:seed** and **npm.cmd run demo** target .wrangler/pulse-demo when PULSE_LIFECYCLE is unset. The automated 5D scenario connects only to 127.0.0.1:5281 and opens .wrangler/pulse-lifecycle read-only for assertions. Start its server using the lifecycle mode in [the manual guide](MANUAL_TESTING_GUIDE_5D.md). Only the seed command reads PULSE_LIFECYCLE. It does not redirect a running demo server. The scanner simulator has its own explicit qa or demo argument. No helper accepts a production store.

In each store the metadata database is under v3/d1/miniflare-D1DatabaseObject and the private local R2 metadata is under v3/r2/miniflare-R2BucketObject. The actual local object bytes are under v3/r2/pulse-local-private-documents/blobs when initialized. All three D1 stores were checked through migration 0031_workforce.sql. No new migration was necessary.

1. The React form sends a request with the current signed identity. Express handles it in the local Worker. workforce.ts checks the signature, employee active state and role grants. Drizzle reads identity records through DB. Module-specific SQL checks the actor again before accepting protected writes. The browser never connects to SQLite or R2 directly.
2. The employee.created audit trigger assigns Review employee profile plus any active onboarding_templates. GET /onboarding/progress uses workforce_directory, onboarding_items and document_requirements_status. Employee results cover self. Admin results cover active people. POST /onboarding/tasks assigns an additional item. POST /onboarding/tasks/:id/submit sets submitted_at. Admin verification uses /verify and corrections use /return. workflow_history and audit_events retain actions. Invitation previews use /onboarding/invitations/:id/capture and local_invitation_messages. No delivery claim is made.
3. POST /documents/required links a person to a category in required_documents. POST /documents/upload/:category validates the PDF, reserves a document_uploads entry and stores bytes in DOCUMENTS. Finalization creates employee_documents metadata for the version and document_scan_jobs for its object key, version and SHA-256 digest. D1 contains the references, status and byte count. R2 contains the file. A D1 backup alone cannot restore file bytes.
4. The isolated script inserts a simulated document_scan_results row only for a matching generated file and job. Database checks govern the transition to pending_review. POST /documents/:id/correction returns a version for replacement. POST /documents/:id/release requires an authorized reviewer other than the owner and eligible evidence in releasable_documents. GET /documents/:id/download requires release and an authorized identity and validates the bytes. The latest requirement can be verified while an older version retains its correction record. Review outcomes in this demonstration do not certify real-world malware safety.
5. GET /leave/estimate resolves assignments, calendars, working_days and holidays. POST /leave/grant sets pto_grants. POST /leave creates leave_requests with the responsible manager and work_dates. POST /leave/:id/decision requires pending status and applicable authority. leave_journal stores the change to reserved and used days. GET /leave/ledger supplies Admin balances by year and pending request metadata without private reasons. The submission date comes from leave.applied when available. Legacy records without this evidence show Not recorded.
6. POST /time stores timesheets with a snapshot of lines, revision, manager and target. POST /time/:id/decision checks manager, submitted status and revision. timesheet_events records revisions. Approved entries are locked. Reports and audit history read committed records after refresh.

### Reproduce the retained readback

The employee below is a completed QA example. Do not use the number for a new hire. These checks are local, read-only and safe to repeat.

~~~powershell
Set-Location D:\VeonIT\veonit-pulse
$n = 'D516352125'
node scripts/inspect-pulse.mjs qa employees $n
node scripts/inspect-pulse.mjs qa onboarding $n
node scripts/inspect-pulse.mjs qa documents $n
node scripts/inspect-pulse.mjs qa versions $n
node scripts/inspect-pulse.mjs qa reviews $n
node scripts/inspect-pulse.mjs qa allocations $n
node scripts/inspect-pulse.mjs qa leave $n
node scripts/inspect-pulse.mjs qa balances $n
node scripts/inspect-pulse.mjs qa journal $n
node scripts/inspect-pulse.mjs qa timesheets $n
node scripts/inspect-pulse.mjs qa audit $n
~~~

Expect a retained inactive employee, a completed checklist, two file versions, one approved and one rejected paid request, one remaining day from two, an approved week, a closed assignment and employee.deactivated. The views count only active people for the workforce. The helper does not expose document contents or signing information.

## 5E · Inspect the local lifecycle

The stores are independent. demo selects .wrangler/pulse-demo on 5280, qa selects .wrangler/pulse-lifecycle on 5281 and dev selects .wrangler/state. The helper opens SQLite read-only and limits output to 100 records. From the repository root in PowerShell use a number printed by your own QA run. The example is an inactive synthetic QA hire.

~~~powershell
$n='D514257358'
node scripts/inspect-pulse.mjs demo workforce
node scripts/inspect-pulse.mjs qa workforce
node scripts/inspect-pulse.mjs qa pending
node scripts/inspect-pulse.mjs qa customers
node scripts/inspect-pulse.mjs qa projects
node scripts/inspect-pulse.mjs qa calendar
node scripts/inspect-pulse.mjs qa revisions
foreach ($view in 'employees','onboarding','versions','reviews','allocations','balances','leave','journal','timesheets','decisions','notices','audit') {
  node scripts/inspect-pulse.mjs qa $view $n
}
~~~

| Action | Stored effect and inspection |
|---|---|
| Hire and onboard | employees, employee_contacts and reporting_lines identify the hire. onboarding_items tracks submission and verification. required_documents and employee_documents track requirements and versions. Only the protected fixture can produce the tested clean document_scan_results through document_scan_jobs. R2 bytes stay private. |
| Allocate and relieve | projects.customerId identifies the customer. assignments holds the inclusive date range and internal manager. Relief closes a row. Reassignment creates a new one. workforce_directory reflects today's status. |
| Change a holiday | calendars gives the working week. holidays preserves the initial date. Migration 0032 adds holiday_changes, an append-only revision path, and effective_holidays, which resolves the latest name and omits archived dates. A rename requires the current revision. Archive checks future dates, overlapping pending or approved leave and existing weekly sheets. An archived key remains reserved. |
| Request leave | pto_grants sets the paid entitlement. leave_requests stores calculated work_dates. leave_journal reserves pending paid days, converts approved days to use and releases rejected days. |
| Record time | timesheets stores the Monday, lines, revision, manager and target snapshot. project_timesheet_policy and weekly_targets affect applicable periods. timesheet_events records draft, submission, return, resubmission and approval. monthly_missing_weeks feeds the dashboard. |
| Publish and read | publications holds versions. current_publications resolves active editions. publication_receipts stores a first read per recipient. notifications records personal workflow messages and read_at. The verified-document trigger fires on a transition. audit_events retains business history. |

The 5E hire has five time revisions, two leave decisions, two document versions and an inactive employee row after restart. The tested backup restores SQLite. Restoring separate R2 content requires its own procedure.
