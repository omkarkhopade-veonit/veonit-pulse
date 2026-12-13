# Restricted QA handoff for Ankita

Use docs/LOCAL_MVP.md for loopback setup. Run scripts/check-workflows.mjs only on a synthetic development database: it creates persistent test records, including customers, employees, calendar years and short-lived invitation captures. Review admin-workflows.png, employee-workflows.png and mobile-workflows.png in docs/ui-review/phase-1-step-4.

1. Create an employee with department, location and internal RM. Confirm generated tasks, historical template retention and the local invitation link. Retry the same capture revision from two windows.
2. Verify each employee sees only their tasks, contact and documents. Request a category, upload, request a correction and replace it. Quarantine must block download.
3. Assign, relieve and reassign an employee. Check rejected overlap and management exclusion. Change the organizational RM and verify history. Check billable project weekly requirement dates.
4. Apply across a configured holiday. Verify reservation, employee self-review denial, scoped Leadership review, duplicate-decision denial and journal totals. Exercise a manager outside the assigned department before remote release.
5. Return and resubmit a timesheet. Check approved locking. Publish, download and archive a policy. Check the employee loses download access. Compare exported totals against the synthetic transactions.
6. Check mobile layout, keyboard focus, form errors and screen-reader navigation on both authenticated workspaces. Capture failures with synthetic IDs and request correlation only.

Restricted QA deployment needs a separate identity policy, private storage, isolated data, approved hostname and release authorization. The local evidence covers development only.

Step 5 local checkpoint is uncommitted on develop, based on 123228c, migration 0015. QA can exercise the fixture release cases in QA_TEST_CASES.md. Record the role, browser, viewport, synthetic record ID, steps, expected/actual result and request correlation ID. Exclude cookies, JWTs and document bytes from defect reports.
