# Step 5B local leadership demonstration and QA

17 December 2026. Version 1.0.0, uncommitted develop working tree based on 8fb2787. The working tree includes the earlier Step 5 candidate and migrations through 0030. Preserve the populated synthetic database.

## What caused the profile placeholder

The original /employee/profile was an explicitly opted-in presentation route containing an EmptyState. The signed profile editor and all other database-backed components were mounted together under /account. The previous browser test even expected a placeholder after sidebar navigation. The earlier weighted coverage measured business workflows and permissions. It did not establish browser acceptance of those routes.

The ordinary /admin and /employee trees now require a server session, load the employee and permission inventory, and select the workspace from the server result. Anonymous deep links lead to sign-in. A role mismatch leads to the holder's own dashboard. The two illustrative dashboards are available only under /dev/preview in opted-in loopback development. /account remains available for existing integrations and combined-workflow regression testing.

## Route inventory

Before this change both sidebar dashboards used illustrative data. Every other existing sidebar destination was a placeholder. Admin documents was missing from navigation. Team approvals was always hidden. Each row below now exposes a local working screen. The qualifiers identify limits on individual capabilities.

| Admin route under /admin | Local function | Evidence to check |
|---|---|---|
| dashboard | Active workforce, department totals, recent joiners, missing mandatory weeks, queues and personal tasks | Totals and task links use the overview API |
| employees | Search, sort, department/location/customer/project/status filters, create and edit, stale write handling | Reopen a saved synthetic record |
| onboarding | Checklist assignment, review, correction, templates, local invitation outbox | Checklist persists across employee and Admin sessions |
| documents | Category requests, version history, uploads; separate reviewer grant controls review and release | Owner and reviewer denials, quarantine, recovery and digest checks |
| reporting-managers | Effective reporting history and authorized RM changes | Current revision required |
| customers | Create, search, rename and archive | Dependencies can block archive |
| projects | Create, edit, archive and configure effective timesheet policy | Customer and project links persist |
| allocations | Assign, relieve and inspect dated history | Overlap, non-billable management and invalid manager denials |
| leaves | Annual PTO, adjustments, applications and authorized review | Reservation, scoped decision and journal reconcile |
| timesheets | Weekly entries, target, history and assigned RM queue | Approval locks submitted entries |
| holidays | Annual calendars, working-week revisions and holiday publication | Calendar year, customer and applicable dates |
| announcements | Draft, publish, archive and target announcements | Announcement-only editor and library |
| policies | Publish, supersede and archive policy editions | Published audience receives the current edition |
| reports | Operational, leave and time reports, restricted exports, searchable audit and resource history | Compare filtered values and export request ID |
| settings | Permissions, grant history, departments, theme selector and sign-out | Admin status alone confers no grant-editing capability |

| Employee route under /employee | Local function | Evidence to check |
|---|---|---|
| dashboard | Personal balances, tasks, allocation, holiday and publication summaries | Greeting identifies signed employee |
| profile | Read-only employee identity, joining date, department, location, RM and project; revision-controlled contact and checklist | Save phone, refresh, complete cross-role checklist |
| documents | Own upload, replacement, quarantine status, authorized download | Unrelated records inaccessible |
| allocation | Own project and RM history, classification and effective dates | No reassignment action |
| leaves | Balance, working-day estimate, application, withdrawal, decisions and journal | Date estimate shares the server's submission calendar logic |
| timesheets | Daily entries, draft, submission, returned corrections, decision history | Approved week remains locked |
| holidays | Year selection and assignment-applicable holidays | Empty year is explicit |
| announcements | Read applicable announcements and record receipt | Scope includes department and publication dates |
| policies | Current applicable policy editions, read receipt and download | Archived policy download denied |
| settings | Own permission inventory, history and sign-out; theme in header | No permission mutation |
| team-approvals | Additional route for RM and scoped Leadership | RM sees leave and time queues; scoped Leadership sees leave only; ordinary employee deep link returns home |

RM and Leadership share the other ten Employee routes. The synthetic Admin also holds an assigned RM grant and a separate document-reviewer grant. /, /login and both workspace roots resolve against the server session. /dev/status and /dev/preview are local development tools. /dev/preview/admin and /dev/preview/employee are illustrative views. Unknown top-level URLs display a not-found screen.

## Demonstration and manual QA

Run the signed launchers in separate PowerShell terminals from the repository. Each opens its own Edge context. The local fixture expires after ten minutes. Relaunch the appropriate identity to renew it. Opening a URL in an unrelated browser session correctly shows employee sign-in.

~~~powershell
node scripts/local-session.mjs admin http://127.0.0.1:5173
node scripts/local-session.mjs employee http://127.0.0.1:5173
node scripts/local-session.mjs alternate http://127.0.0.1:5173
node scripts/local-session.mjs leadership http://127.0.0.1:5173
~~~

If the server is stopped, use the existing local dependencies and fixture key. On a fresh synthetic checkout apply migrations and seed as documented in LOCAL_MVP.md. Start one listener:

~~~powershell
$env:VITE_PULSE_PREVIEW = '1'
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
~~~

1. Open Admin dashboard. Compare headcount and department distribution. Open Employees, select a synthetic employee, edit a permitted field and verify the value after refresh.
2. In Admin Onboarding assign a uniquely titled requirement to DEMO-002 (seed ID 2). In the Employee window open My Profile, save a permitted contact, reload and submit that requirement. Return it for correction or confirm completion as Admin. Reload Employee profile and verify the persisted state.
3. Open My Allocation, My Leave and My Timesheet as Employee. Inspect project/RM and request a working-day estimate in a configured year. For approval and time-entry scenarios use a new synthetic record and eligible dates. Confirm self-approval and unrelated-manager access are denied.
4. Open Documents, upload a synthetic PDF to an assigned category and confirm quarantine. Only the isolated scanner fixture in the release suite generates test evidence. Then publish a department-scoped announcement and check the employee library. Publish a policy and verify it appears only in Company Policies.
5. Open Admin Reports, filter records and compare the total with the CSV. Open the resource history. As Employee, visit /admin/reports. Expect your Employee dashboard; a direct restricted API request returns 403.
6. Switch themes and test mobile navigation with the keyboard. Check the official logo, visible focus and drawer close/focus return. Compare against the screenshots in docs/ui-review/phase-1-step-5b.

## Jira-ready handoff

| Type / priority | Summary and owner | Acceptance |
|---|---|---|
| Fixed defect / High | Sidebar rendered Planned module for signed-workflow destinations. Engineering | Route suite must pass for all four identities, direct URLs, refresh and role denials |
| Fixed defect / Medium | Reports form and queue shared a React key. Engineering | No duplicate-key console messages when opening the report or applying filters |
| Acceptance task / High | Independently validate restricted HR workflows and accessibility. Ankita | Record browser, role, synthetic record, steps, expected/actual, request ID and redacted screenshot. Reconcile sensitive denials and persisted state |
| Policy task / High | Confirm sensitive profile fields and birthday visibility. HR and Security | Specify required fields, lawful access, masking, retention and audience before collecting bank, nominee, family or birthday data. Current local profile supports employment context and contact phone |
| Integration task / High | Approve role-grant authority, provider configuration and restricted QA. HR, IT and Security | Provide authority matrix, live Access and sender evidence, trusted scanner and managed restore results before release |

Production gates approved: 0/5. See PRODUCTION_INTEGRATION_READINESS.md for owners and evidence. Independent QA, live corporate OTP, real invitations, trusted production scanning, managed database/recovery, QA infrastructure and outstanding HR rules remain open. No remote deployment is part of this candidate.
