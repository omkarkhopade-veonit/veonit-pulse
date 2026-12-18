# Leadership walkthrough · 18 December 2026

Start at 20:30 IST. Allow 40 minutes. Rehearse using [the isolated test guide](MANUAL_TESTING_GUIDE_5D.md) before the 18:00 IST freeze. Use a fresh session at about 20:25. Present synthetic information only. If the existing dataset includes developer-created records, avoid displaying unrelated rows or private details.

## Setup

In each PowerShell window first run **Set-Location D:\VeonIT\veonit-pulse**. If the presentation server is running, skip startup. Otherwise use a fresh terminal with PULSE_LIFECYCLE unset.

~~~powershell
npm.cmd run demo:seed
npm.cmd run demo
~~~

The seed runs local migrations and preserves the existing marked data. Check http://127.0.0.1:5280/api/v1/health. Open one terminal per role and leave it running. Start with Admin, Aarav and Karan. Leadership is optional.

~~~powershell
node scripts/local-session.mjs admin http://127.0.0.1:5280 --demo
node scripts/local-session.mjs employee http://127.0.0.1:5280 --demo
node scripts/local-session.mjs alternate http://127.0.0.1:5280 --demo
node scripts/local-session.mjs leadership http://127.0.0.1:5280 --demo
~~~

Priya Shah opens http://127.0.0.1:5280/admin/dashboard. Aarav Deshmukh, Karan Mehta and Ananya Iyer open http://127.0.0.1:5280/employee/dashboard. Karan has RM permissions. Ananya has scoped Leadership authority for leave. An ordinary browser may show sign-in. Each launcher signs only its own local session. Demo sessions last 60 minutes from launch. If a session expires, relaunch it and check existing records before repeating any write. After actions in another window refresh the receiving screen.

Keep a separate inspection terminal. For the live walkthrough generate a fresh number and retain the printed values. Do not run regression scripts against this store. A live hire leaves an inactive audit trail after the demonstration.

~~~powershell
$n = 'D5' + (Get-Random -Minimum 10000000 -Maximum 100000000)
$email = 'diya.' + $n.ToLowerInvariant() + '@example.invalid'
$n
$email
node scripts/inspect-pulse.mjs demo employees $n
node scripts/inspect-pulse.mjs demo workforce
~~~

## 0–5 minutes · Where is capacity available?

Priya → Dashboard. Explain the organization's staffing decisions. Click Unallocated Employees to see the people behind the count. Return via Dashboard. The verified initial split was **12 = 5 + 2 + 4 + 1**. Use the live totals if the roster has changed.

| Metric | Explanation |
|---|---|
| Total Employees | All active employees. |
| Allocated Employees | Non-management staff currently assigned to external projects. |
| Unallocated Employees | Non-management staff with no current assignment. |
| Internal Operations | Non-management staff assigned internally. |
| Management & Board | Employees explicitly classified as management. Never counted on the bench. |
| Technology – Operations Distribution | One recorded specialty per active employee, independent of department or role. Select a bar to inspect the list. |
| New Joiners | Active people who joined in the last 30 calendar days including today. |
| Pending Documents | Distinct recent joiners who owe at least one missing or returned file. Click for Onboarding. Files already submitted for review are excluded. |
| Pending Mandatory Timesheets | Missing required employee-weeks for Mondays this UTC month after Friday has passed. Expand for person, customer and project. |
| Current Project Allocation | Staffed projects with customers, managers and people based on date-effective assignments. View employees opens the directory. |

Switch to Aarav. Paid Leave Balance is the current grant less approved and reserved paid days. Leave Requests Awaiting Approval counts pending personal requests. Hours Logged This Week totals entered minutes divided by 60. Pending Tasks lists actions the employee can take. The employee sees their own allocation, holidays, announcements and policies. None of these cards confers approval authority.

## 5–10 minutes · Create a hire

Priya → Employees → Add Employee. Enter Diya Kulkarni, printed number and email, 555-0112, 1 Dec 2026, Software Engineering, Pune, Software Engineer, Software Development, Karan Mehta · VN-104 and Standard. Click Create employee. Search by number and open View. Explain that employees, employee_contacts, reporting_lines and invitations are recorded together. The invitation is pending. No email is sent. Edit Employee → Software Engineer II and 555-0165 → Save Changes. Refresh and confirm. The manager relationship is managed separately for audit history.

## 10–20 minutes · What does the employee still owe?

Priya → Onboarding. Find the employee and show the assigned profile checklist. Private documents → Document owner = Diya with this number → Education certificate → Request document. This is an assigned requirement in required_documents. Other document categories require HR direction.

In the inspection terminal print the employee launcher command and create the safe sample PDF. Copy the printed launcher into another project terminal. Use the generated path in the file chooser.

~~~powershell
"node scripts/local-session.mjs $n http://127.0.0.1:5280 --demo"
node scripts/demo-document.mjs demo $n create
~~~

1. Diya → Complete Later → refresh → Continue → My profile → verify the number and phone → Submit for checklist review. Priya → Onboarding → Search onboarding checklist by number → Confirm completion. Checklist submission and completion are separate onboarding_items transitions.
2. Diya → Documents → Upload → select the generated PDF → Submit Document. Show the transition to Security Check in Progress. Metadata and versions are in D1. Bytes are private in R2. The separate local command simulates a known clean scanner response for this file alone.

~~~powershell
node scripts/demo-document.mjs demo $n scan
node scripts/inspect-pulse.mjs demo reviews $n
~~~

3. Priya as authorized reviewer → Private documents → search number → enter correction instructions → Request correction. Diya refreshes → Resubmit → choose the fixture again → Submit Document. Run the same scan command once for the new version. Priya refreshes → Verify document. Return to Diya's Dashboard. Show onboarding completion and the removed upload task. Review authority comes from document_reviewers. The simulation cannot release a file on its own.

## 20–24 minutes · Put the employee on a project

Priya → Allocations → select Diya, Sahyadri Logistics / Route Planner, Karan Mehta and 1 Dec 2026 → Assign project. Show the assignments row and changed allocation count. Diya → My allocation and Holidays. Project dates determine the applicable customer calendar and approval route. A second concurrent assignment is prohibited.

## 24–31 minutes · Who decides leave?

Priya → Leave requests → Leave Management → Manage annual grants → choose Diya, 2026 and two paid days → Record annual grant. Explain that this is a test value. The grant comes from pto_grants. Above the balance table, organization requests are visible without a general Admin approval right.

Diya → My leave → Apply for Leave → Paid time off → 2 Dec 2026 for both dates → Family event → Submit request. Available drops to one as leave_requests reserves one working day. Karan → Team approvals → search number → Approve leave → Confirm decision. Diya submits 3 Dec separately. Karan refreshes, chooses Reject leave, adds “Please reschedule” and confirms. Show the journal and balance. Taken is one, reserved zero and available one. Assigned RM or scoped Leadership may decide leave. The applicant cannot self-approve.

~~~powershell
node scripts/inspect-pulse.mjs demo journal $n
node scripts/inspect-pulse.mjs demo balances $n
~~~

## 31–35 minutes · Weekly work

Diya → My timesheet → Monday 7 Dec 2026 → enter 480 billable minutes for each of 7–11 December → Submit week. The assigned project allows this submission. Karan → Team approvals → refresh → Timesheet approvals → Approve. Show the locked approved week after refreshing Diya's view. timesheets records the approved weekly snapshot. timesheet_events retains decisions. Only the assigned authorized internal RM approves time.

## 35–39 minutes · Evidence and offboarding

Priya → Reports → Operational reports → Leave requests → filter employee and Apply filters. Explain two requested days and only one consumed. Recent audit events → Search audit history by number. Allocations → Search assignment history → Relief date 15 Dec 2026 → Relieve assignment. Employees → search → Deactivate → End of fixed-term engagement → Confirm deactivation. Verify the retained inactive record, lost access and restored Dashboard counts. Deactivation keeps evidence for later review.

~~~powershell
node scripts/inspect-pulse.mjs demo employees $n
node scripts/inspect-pulse.mjs demo allocations $n
node scripts/inspect-pulse.mjs demo timesheets $n
node scripts/inspect-pulse.mjs demo audit $n
node scripts/inspect-pulse.mjs demo workforce
~~~

## 39–40 minutes · Decisions

Request confirmation of the [identity approach](IDENTITY_DECISION_5D.md), leave delegation, annual eligibility, reviewer scope, required categories and retention. Production scanning, mail and external authentication are outside this local demonstration. This timing is a proposed agenda. End by closing the signed windows and stop the server with Ctrl+C when finished.
