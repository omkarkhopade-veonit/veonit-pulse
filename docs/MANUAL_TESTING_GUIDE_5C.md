# Step 5C independent testing

Use Edge and PowerShell. Run one server at a time. For a presentation use [the demo script](DEMO_SCRIPT_5C.md). For rehearsal, stop your presentation server first and use the separate lifecycle store. Leave existing data intact. In the first terminal run

~~~powershell
Set-Location D:\VeonIT\veonit-pulse
$env:PULSE_LIFECYCLE='1'
try { npm.cmd run demo:seed } finally { Remove-Item Env:PULSE_LIFECYCLE }
node node_modules/vite/bin/vite.js --mode lifecycle --host 127.0.0.1 --port 5281 --strictPort
~~~

Open two more PowerShell windows in the same folder. Run one command per window.

~~~powershell
node scripts/local-session.mjs admin http://127.0.0.1:5281 --demo
node scripts/local-session.mjs employee http://127.0.0.1:5281 --demo
~~~

For automated replay run **node scripts/check-lifecycle.mjs** from another terminal before manual creation. It creates a fresh number, retains inactive history and updates the Step 5C evidence PNGs. Do not run two copies together. For database checks below use **node scripts/inspect-pulse.mjs qa employees**, replacing employees with the specified query. See [storage and commands](DATABASE_AND_WORKFLOW_GUIDE.md).

## Test inputs

Start on Priya Shah's Dashboard. Each row starts with the sidebar destination from this Admin window unless another role is given. Run in order. Use a fresh number and matching email for every run. After a session timeout relaunch the relevant command, search for the number and resume from the last confirmed state. Read-only checks have no toast or cleanup. For interrupted writes search before retrying and finish steps 12–14 to retire the synthetic employee. Never deactivate a seed identity.

| Add Employee field | Enter or select |
|---|---|
| First name / Last name | Diya / Kulkarni |
| Employee number / Corporate email | VN-181226 / diya.vn-181226@example.invalid |
| Contact phone / Joining date | 555-0112 / 1 December 2026 |
| Department / Location | Software Engineering / Pune |
| Designation / Technology or operations | QA Engineer / QA Automation |
| Internal Reporting Manager | Karan Mehta · VN-104 |
| Workforce classification | Standard · allocate later |

## Expected and observed results

The signed run used VN-596210. Baseline counts apply to the December fixture. The observed column distinguishes automation from instructions for additional manual checks.

| Test and steps | Expected result and database check | Observed and recovery |
|---|---|---|
| 01 Employees → Add Employee → complete the table → Create employee | Employee created. Invitation pending. One employees row and employee.created in audit. | VERIFIED THROUGH UI. Row visible. For duplicate data choose a new number and email. |
| 02 Employees → Search employees → enter the number. Also try the full name and email separately. | The saved row is immediately discoverable. Name may match earlier rehearsals. | VERIFIED THROUGH UI for immediate row and number after refresh. Clear filters and Clear search before switching terms. |
| 03 Press Ctrl+R → Employees → Search employees → number → View | Employee profile with the original designation and manager. | VERIFIED THROUGH UI. Profile opened. Check All statuses if absent. Click Cancel. |
| 04 In PowerShell run the qa employees and audit queries | Stored number, active 1, QA Engineer and a creation event. | VERIFIED THROUGH UI with direct D1 readback. If missing check port and store before submitting again. |
| 05 Employees → find number → Edit → Designation = Quality Lead, Office location = Mumbai, Contact phone = 555-0134 → Save employee changes | Employee updated. employees and employee_contacts change. | VERIFIED THROUGH UI. On conflict reload, reopen and compare current values. |
| 06 Ctrl+R → Employees → find number → View | Quality Lead, Mumbai and saved phone remain. | VERIFIED THROUGH UI and D1. Location key 3, phone matched. Cancel to close. |
| 07 Employees → Add Employee → repeat original inputs → Create employee → append A only to Employee number → Create employee | Employee number already exists. Then Corporate email already exists. No second employee. | VERIFIED THROUGH UI. Both errors shown. Cancel without changing the original. |
| 08 Employees → Add Employee → leave blank → Create employee | First name is required. No insert. | VERIFIED THROUGH UI. Enter missing data or Cancel. |
| 09 Employees → find number → View → inspect Reporting manager selected in 01 | Karan Mehta. reporting_lines.manager_id references the active internal RM. | VERIFIED THROUGH UI with D1 key 4. Check managers query if unavailable. Cancel. |
| 10 Allocations → Assign employee = Diya with your number → Destination project = Sahyadri Logistics / Route Planner → Internal reporting manager = Karan Mehta → Effective start = 1 Dec 2026 → Assign project → Dashboard | Changes saved. One open assignments row. Total 13, allocated 6. | VERIFIED THROUGH UI. HTTP 201 and both increases checked. Inspect allocations before retry. |
| 11 Allocations → repeat 10 for Nila Retail / Store Insights on 4 Dec | Changes could not be saved. Check dates, duplicates and active assignments. No overlapping row. | VERIFIED THROUGH UI. HTTP 400. Continue with relief. |
| 12 Allocations → Search assignment history → number → open row → Relief date = 5 Dec → Relieve assignment. Repeat 10 for Store Insights on 6 Dec. Relieve it on 10 Dec. | Changes saved after each write. Two historical ranges with inclusive ends. | VERIFIED THROUGH UI. Both relief responses 200, reassignment 201. If blocked, check the correct employee and dates. |
| 13 Employees → find number → Deactivate → Reason = End of fixed-term engagement → Confirm deactivation | Employee deactivated. active becomes 0. employee.deactivated recorded. | VERIFIED THROUGH UI. Resolve current or future assignments and direct reports first. Never bypass these checks. |
| 14 Ctrl+R → Employees → Filter employees → Employment status = Inactive → Apply directory filters → search number → View → expand Allocations and Activity → Dashboard | Inactive record, two assignments, retained audit and original workforce counts. | VERIFIED THROUGH UI for inactive row and totals. D1 confirmed projects 2 and 3 and traced creation and deactivation. Clear active-only filters if hidden. |
| 15 Aarav's Employee Dashboard → confirm Employees absent → enter http://127.0.0.1:5281/admin/employees in that window | Return to Employee dashboard. Directory API forbidden. No write. | VERIFIED THROUGH UI and HTTP 403. Confirm the window belongs to Aarav. |
| 16 Priya's Dashboard → select each Active Workforce row → compare directory → Dashboard. Repeat for New Joiners, Pending Documents and each View employees. Click Pending Mandatory Timesheets. | Baseline 12, 5, 2, 4, 1. Recent 2, pending documents 2. Compare missing submissions with pending query. | VERIFIED THROUGH UI. All drill-down counts matched, four missing weeks on 17 Dec. Recheck dates and pagination if counts change. |
| 17 Dashboard → select each Technology – Operations Distribution bar → compare employees query → return to Dashboard | Every active discipline count matches. No employee counted twice. | VERIFIED THROUGH UI against D1. Exclude inactive history and compare specialty, not department. |
| 18 Compare choices in 01, 05 and 10 with departments, locations, managers, projects and allocations queries. | Software Engineering, Pune then Mumbai, Karan and both named projects resolve correctly. | VERIFIED THROUGH UI for lifecycle selections. D1 keys 1, 1 then 3, 4 and projects 2 then 3. PARTIALLY IMPLEMENTED for exhaustive save verification across other modules. Refresh stale choices. |
| 19 Compare Priya's Dashboard with Aarav's Dashboard. | Only Aarav sees personal leave and weekly hours in this comparison. No write. | VERIFIED THROUGH UI. Confirm names and relaunch correct role if mixed up. |
| 20 Employee → My profile, My leave, My timesheet, Documents. Admin → Onboarding, Leave requests, Timesheets, Private documents. Run the regression commands below for actual writes. | Separate fixtures exercise scoped workflows and quarantine. | VERIFIED THROUGH UI for signed workflow coverage, VERIFIED THROUGH API ONLY for release checks. If a test fails retain the first failing status and inspect the isolated development setup. |

## Regression replay

Stop lifecycle first. Use the normal local development database with the existing Step 5B synthetic seed and local fixture settings. These suites create synthetic records and update older screenshot evidence. Do not run against presentation data. See STEP_5B_QA.md for setup. Start **npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort** and run in another terminal

~~~powershell
node scripts/check-workflows.mjs http://127.0.0.1:5173
node scripts/check-document-release.mjs http://127.0.0.1:5173
python scripts/check-document-scans.py
python scripts/check-upload-recovery.py
npm.cmd test
~~~

Stop that server and return to the demo procedure. Rehearsal history remains in its own database.
