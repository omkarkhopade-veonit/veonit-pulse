# Dashboard metric dictionary

All date arithmetic uses SQLite UTC today. Counts reflect committed data at page load. Return to Dashboard or refresh after changes. Admin counts come from GET /api/v1/workforce/employees/summary. The active directory view joins employees to assignments whose start and inclusive end contain today. An open end continues indefinitely. The database prohibits overlapping assignments. Organization masters have archive flags. Employees use active status. Inactive people are excluded. Role grants never determine billing classification.

| Admin label | Meaning for leadership and exact rule | Destination |
|---|---|---|
| Total Employees | Current active people. Count employees where active=1. Baseline 12. | Active directory |
| Allocated Employees | Active non-management people on current external customer projects. Baseline 5. | Active allocated people |
| Unallocated Employees | Active non-management people without a current project. Baseline 2. | Available capacity |
| Internal Operations | Active non-management people on internal customer projects. Baseline 4. | Internal employees |
| Management & Board | All active employees with management=1, independently of assignment or role. Baseline 1. | Management records |
| Technology – Operations Distribution | Active people grouped once by explicit specialty, null shown as Unclassified. Bar length relative to largest group. Department remains separate. | Active people with that exact specialty |
| New Joiners | Onboarding volume. Active employees joined today or in the previous 29 days, excluding null and future dates. Baseline 2. | Recent employee list |
| Pending Documents | New joiners above with at least one missing or correction requirement in document_requirements_status. Count each person once. Pending verification is excluded. Baseline 2. | Onboarding filtered to recent joiners with outstanding documents, then View details |
| Pending Mandatory Timesheets | Distinct active employee and Monday pairs from monthly_missing_weeks. Mondays belong to the current UTC month, Friday must have passed. A required assignment overlaps Monday–Friday and is internal or explicitly mandatory under the latest effective project rule by overlap end. Optional external work alone is excluded. Draft or absent counts. Submitted, approved and returned count as submitted. Baseline 4 on 17 December. | Expand employee, week, customer and project. Multiple required projects can produce more detail rows than employee-weeks. |
| Current Project Allocation | Current active people including internal projects, grouped by customer/project, with distinct assigned managers. Only staffed projects shown. A management employee on an internal project still belongs to management in workforce totals. | View employees opens project-filtered active directory |

## Employee dashboard

GET /api/v1/workforce/overview uses authenticated identity. The four cards link to Leave, Leave, Timesheets and Pending Tasks respectively.

| Label | Calculation and purpose |
|---|---|
| Paid Leave Balance | Current-year pto_grants days less approved and pending paid leave by start year. No entitlement displays Pending. Employee can plan available time. |
| Leave Requests Awaiting Approval | Own pending paid and unpaid requests across dates. Excludes rejected, approved and withdrawn. |
| Hours Logged This Week | Sum internal and billable minutes in the employee's current UTC Monday timesheet divided by 60, including draft work. |
| Pending Tasks | Count returned timesheets, missing mandatory previous workweek, missing required files, latest corrections, unsubmitted incomplete onboarding and authorized outstanding reviews. Uploaded items waiting on reviewers and optional unsubmitted customer weeks do not count. Each item opens its module. |
| My activity | Pending leave as above, applicable current publications without a receipt, and latest saved week with minutes and status. Informational. |

Employee allocation uses the same inclusive dates. Holidays use the assignment on each holiday. Recent announcements respect dates and department. The demonstration seed contains dated December 2026 examples, so later sessions may show different results.

## 5E · Reading the dashboards

Earlier baseline examples describe the seeded QA store. On 18 December QA reconciled to 12 active (5 allocated, 2 available, 4 internal, 1 management). Presentation had 13 (5, 3, 4, 1). The extra record is preserved. Never use the rehearsal totals to override presentation data.

- A bar compares headcount with the largest group. It does not measure utilization or contracted hours. A project link opens the active directory filtered by that project. Expand missing weeks to see who needs to submit.
- Employee progress uses the saved target, then the latest effective Monday setting, then time_settings. Remaining hours stop at zero. The bar caps at the target while the actual logged total remains visible. It implies no overtime or leave deduction. Upcoming holidays show up to five dates applicable on each assignment day.
- Team overview counts only pending leave in granted Leadership departments. RM cards count that manager's pending requests and submitted weeks for direct reports. The queue remains the decision surface.
- The bell counts unread workflow messages and current unread employee announcements. It displays the latest 30 updates and up to three new announcements. Mark all updates as read covers personal workflow messages up to the displayed cutoff. Open the publication and use Mark as read separately. This is a receipt, not a signature.
- The employee QA check showed 16 days available, one open request, zero hours and three tasks. Time and queue values change with the UTC date and new decisions.
