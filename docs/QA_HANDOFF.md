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

## Local candidate for Ankita, 14 December 2026

Application 1.0.0, working tree based on develop commit 63f1403. The local WIP tag identifies the earlier 81-point checkpoint. Apply migrations through 0028 with the instructions in LOCAL_MVP.md. The fixture launcher uses the existing private loopback key. All test records and uploaded bytes must be synthetic.

| Launcher identity | Scenario | Expected |
|---|---|---|
| admin | Create an employee, set designation, edit location, inspect reporting exceptions, archive an unused master | Edits persist. Stale writes fail. Active dependencies block archival |
| employee | Submit a checklist item, upload a synthetic PDF, submit leave and weekly work | Submitted checklist leaves Pending Tasks. Returned work reappears with its reason. Private uploads stay in quarantine |
| admin (also assigned synthetic RM and designated reviewer) | Return and approve assigned work, request corrections, inspect unfinished uploads | Separate role and record-scope checks apply. Duplicate decisions cannot consume PTO or release files twice |
| alternate | Open the RM queue outside the assigned reporting relationship | Other managers' submissions and unrelated employee records are inaccessible |
| leadership | Review leave in the seeded department and attempt a timesheet decision | Scoped leave permitted; timesheet decision denied |

From a second PowerShell console, run one identity per browser session:

~~~powershell
node scripts/local-session.mjs admin http://127.0.0.1:5276
node scripts/local-session.mjs employee http://127.0.0.1:5276
node scripts/local-session.mjs alternate http://127.0.0.1:5276
node scripts/local-session.mjs leadership http://127.0.0.1:5276
~~~

Use QA_TEST_CASES.md for failure and replay cases. The integration suite creates uniquely named fixtures and preserves previous records. For document recovery use scripts/check-document-release.mjs, which submits clean evidence only for its own synthetic bytes and job. For defect reports include role, screen, expected/actual result, timestamp, request ID and a synthetic record reference. Exclude JWTs, invitation secrets and private contents. Review the screenshots under docs/ui-review/phase-1-step-5.

Employee record context shows the latest 30 records per history section. The paginated workflow timeline covers events recorded from migration 0028 onward. Earlier audit activity remains available separately. Correlation IDs are present for selected event producers. Existing calendar revisions predating the history migration retain their observed state with unknown author/time. Historical notifications without a source ID retain their message. Review grant-management authority, historical task retention and report definitions before further credit. Live OTP, scanner operations, invitation transport, production data selection/recovery and restricted QA are unverified. Remote QA requires a separate hostname, corporate access policy, private bindings, isolated fixtures, recovery rehearsal and release authorization.

## Manual review of the local checkpoint

~~~powershell
git branch --show-current
git status
git remote -v
git diff --stat
git diff --check
git add .
git diff --cached --stat
git diff --cached --name-only
git diff --cached --check
~~~

Inspect every staged path. Exclude .dev.vars, confidential PDFs, local D1/R2 data, build output and test caches. For an accepted intermediate checkpoint use:

~~~powershell
git commit -m "wip: verify local HR workflows, private upload recovery and QA handoff"
git push origin develop
~~~

Reserve the completion tag for milestone acceptance.

Final verification passed on 14 December 2026. Both themes and six viewport widths were exercised in the signed workspaces. The mobile employee dialog passed viewport containment and keyboard focus-return checks. The populated local D1 SQLite backup was restored independently, with matching counts across nine operational tables, clean integrity and clean foreign keys. These checks cover the local candidate. Independent review and remote release remain open.

## Final candidate for Ankita, 15 December 2026

Version 1.0.0, uncommitted develop working tree based on 8fb2787, tag phase-1-step-5-wip-90. Migrations run through 0030. The startup procedure in LOCAL_MVP.md and four loopback identity commands above apply. Admin also holds the assigned RM role in the seed. Alternate is the unrelated RM. Local synthetic QA can begin. Formal Step 5 acceptance and all five production gates remain pending.

Use the audit and report scenarios in QA_TEST_CASES.md. File a defect with severity, candidate commit or working-tree reference, role, page, browser/viewport, synthetic resource ID, UTC time/request ID, reproduction, expected result, actual result and a redacted screenshot if needed. Critical covers unauthorized disclosure, escalation or irreversible corruption. High covers a blocked core workflow or incorrect approval/balance. Medium covers recoverable workflow or accessibility failures. Low covers cosmetic issues.

Final regression passed type generation, strict TypeScript, lint, production build, 16 Vitest tests, five scan-contract tests, three disposable upload-recovery tests, migration/seed/restore checks, all three loopback development scripts and the built-preview script. The working database was migrated in place. Smoke suites report scenario groups rather than individual assertion counts. Earlier runs caught a report-selector label defect and a TypeScript result type error. One timed unit run exceeded the existing timeout. Final reruns passed with unchanged timeout. Security review records four moderate development dependency findings. Independent accessibility review, real provider delivery/OTP, trusted production scanning, managed recovery and restricted QA deployment remain open.

### Manual checkpoint after review

Run the review and stage/inspect commands above. Check every staged path for fixture secrets, confidential source material and temporary storage. For this candidate the proposed commit is:

~~~powershell
git commit -m "feat: finalize local HR workflows, audit coverage and QA candidate"
git push origin develop
~~~

Reserve the completion tag for explicit milestone acceptance. Verify that the tag is available locally and remotely before creation. If already present, stop and inspect its target.

~~~powershell
git tag --list phase-1-step-5
git ls-remote --tags origin phase-1-step-5
git tag -a phase-1-step-5 -m "Accepted Phase 1 Step 5 - Local MVP and QA Candidate Finalization"
git push origin phase-1-step-5
git status
git branch -vv
git remote -v
git log --oneline -5
git tag
git ls-remote --tags origin phase-1-step-5
git rev-parse "phase-1-step-5^{commit}"
~~~

## Step 5B route acceptance

Use STEP_5B_QA.md for the current authenticated route inventory, launcher commands, screenshots, six-part demonstration, Jira items and release boundaries. Use /employee/profile in the signed Employee window. The previous /dev/preview navigation instructions apply only to illustrative data.

## Step 5E · Ankita

Use [the manual guide](MANUAL_TESTING_GUIDE_5E.md), [evidence matrix](STEP_5E_REQUIREMENTS_MATRIX.md), [48 test cases](QA_TEST_CASES_5E.csv) and [defect template](QA_DEFECT_TEMPLATE_5E.csv). The CSV status is the independent manual run state. Automation results are in the matrix. The defect template is intentionally header-only.

### Jira mapping

1. Preview the UTF-8 comma-delimited file with double-quote escaping. Use the project's configured test issue type or test management importer. Map Summary directly and Test case ID to the external case reference. These PULSE5E numbers are local case IDs, never Jira issue keys.
2. Map Module to an existing component or label. Match Priority to the company's equivalents. Map Preconditions, Steps, Test data, Expected result and Required role to the test fields. If unavailable, combine these as labeled sections of Description before import. Use the permitted initial workflow status if To run is unavailable. Leave defect reference blank until a real issue exists.
3. Preview two cases, confirm labels, role and step order, then check all 48 unique references. Avoid duplicate imports. No issues were created here.
4. For a failure copy the case fields into the defect template, add actual behavior, reproducibility, severity, build, store, browser size, sanitized request ID and evidence path. Use the configured Bug type and link the actual defect after creation. Retest on a fresh synthetic hire. Never include cookies, keys, document bytes or employee contacts.

Prioritize the weekly editor, overlapping allocations, calendar revision history, notification ownership, scoped denial and CSV filter fidelity. Check keyboard focus, text zoom and screen readers independently. The automated route matrix measures navigation and layout only.
