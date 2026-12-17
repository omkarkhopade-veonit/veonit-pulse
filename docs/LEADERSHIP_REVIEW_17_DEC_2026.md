# Leadership review · 17 December 2026

Source is the 45m41s recording in the local 17 December review DOCX. Timestamps refer to that recording. The PRD and earlier transcript supply existing privacy and role boundaries. The signed demonstration uses fictional people only.

## Confirmed requests

| Recording | Problem and required outcome | Implementation and acceptance check | Status |
|---|---|---|---|
| 02:35–06:31 | Department obscures specialist skills. Use Technology – Operations Distribution. | 0031_workforce.sql stores specialty independently. workforce-summary.tsx shows counts. Compare each chart row to its directory and D1. No role inference. | VERIFIED THROUGH UI |
| 06:38–11:01 | Blank panels, missing allocated count and duplicated bench wording. Show total, allocated, unallocated, internal and management in order. | workforce-summary.tsx, App.css. Equal desktop height, distribution scrolls, only unallocated number red. Light and dark screenshot checks and five drill-downs. | VERIFIED THROUGH UI |
| 12:11–13:44 | Excess space around monitoring. Use compact icons, labels, values and explanations. | Three linked cards with descriptions and hover titles. Check both themes and mobile evidence. | VERIFIED THROUGH UI |
| 15:17–19:24 | Open tasks do not explain outstanding new-joiner paperwork. | Directory summary counts active recent joiners missing files or needing replacement. Two people in demo. Open filtered directory and authorized profile requirements. | VERIFIED THROUGH UI |
| 19:27–20:45, 29:18–31:22 | Personal balances and generic pending leave are misleading. | FunctionalWorkspace mounts the Admin summary separately. Browser asserts absence of personal cards. | VERIFIED THROUGH UI |
| 21:51–24:16 | Lifetime submissions obscure missing work. Show pending mandatory weeks this month by person/project. | monthly_missing_weeks view and expandable table. Four employee-weeks on 17 December. Check against inspect-pulse pending. | VERIFIED THROUGH UI |
| 24:54–25:20 | Employee access originates with employer. Remove login-request count. | Admin create writes employee grant and invitation. No signup or login KPI. Verify directory creation and local invitation capture. | VERIFIED THROUGH UI |
| 25:27 | Possible RM registration authority. | HR must define authorized RMs, department scope, default role, reviewer and revocation. Current create route remains Admin-only. Test unrelated RM rejection before enabling. | BLOCKED BY DECISION |
| 25:46 | Invitation password creation. | Decide between Access OTP and a managed password identity provider. Require one-use expiring invitation, allowlist, verified callback and replay rejection. | BLOCKED BY DECISION |
| 25:46 | Confirm password. | If passwords are approved, require matching fields in provider flow and verify mismatch recovery. | BLOCKED BY DECISION |
| 25:59 | Employee password changes. | Provider-managed reauthentication, recovery, revocation and audit require an identity decision. | BLOCKED BY DECISION |
| 31:22–33:21 | Dedicated leave management, approvals above individual taken and balance rows. | Leave and reporting modules support scoped review, entitlement adjustments and history. A consolidated per-person balance table and approval-first layout remain next milestone work. | PARTIALLY IMPLEMENTED |
| 32:25 | Admin fallback during RM absence. | Define delegation window, absence evidence, scope, escalation audit and self-review denial. Existing RM and Leadership rules govern. | BLOCKED BY DECISION |
| 33:27–33:55, 35:23, 38:01 | Recover earlier design, task icons and clearer language with company theme. | Employee Overview, App.css and official logo. Inspect paid leave, pending tasks, hours, allocation and actions in 10-employee-dashboard.png. | VERIFIED THROUGH UI |
| 35:15–36:27 | Personal allocation hides other projects. | Group current people by project and customer, list managers and open exact employee filter. Five project links checked. | VERIFIED THROUGH UI |
| 38:40–39:40 | Meaningless data and no reliable creation example. | db/demo.sql, demo-seed.mjs, CreateEmployee. Two seed runs preserve roster. Create Diya through signed browser. | VERIFIED THROUGH UI |
| 40:07–42:52 | Technical identifiers, hard-to-find records. | Reference, Directory and Operations use named options. Check employee number, email and name search, reporting line, department, location and project keys. | VERIFIED THROUGH UI |
| 42:52–43:16 | Deletion unclear. | Confirm reason and deactivation, check retained historical assignments, inactive status, access denial and totals. No permanent deletion. | VERIFIED THROUGH UI |
| 43:16–44:45 | Generic failure and unsupported readiness claim. | Old UI reproduced HTTP 400 with unavailable RM. Duplicate number/email and required-field checks exercised in new editor. Signed lifecycle suite reads stored values directly. Original meeting payload unavailable. | VERIFIED THROUGH UI |
| 44:27–45:28 | Demonstrate again at 20:30 IST on 18 December. | DEMO_SCRIPT_5C.md documents 60-minute sessions. Leadership acceptance is pending. | PARTIALLY IMPLEMENTED |

## Implementation decisions for review

The December 18 delivery target is 18:00 IST. Reporting uses UTC and the definitions in DASHBOARD_METRIC_DICTIONARY.md. Management takes precedence, unspecified specialties remain unclassified, missing weeks use completed Monday–Friday periods and recent document counts represent distinct people. These are explicit implementation choices subject to HR review. The session launcher sets an optional one-hour local token. A full-duration meeting rehearsal and independent accessibility review remain outstanding.

## Next milestone

Obtain the provider and authority decisions above. Implement the approved invitation and recovery flow with live restricted tests, actor and scope checks. Build the employee leave ledger and reconciliation by year, distinguish used, reserved and available days, and test authorized delegate decisions and revocation. Confirm cross-month week attribution and deadline exceptions with HR. Keep the five production gates in PRODUCTION_INTEGRATION_READINESS.md open until externally verified.
