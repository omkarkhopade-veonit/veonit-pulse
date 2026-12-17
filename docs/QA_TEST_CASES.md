# Repeatable checks
Run the existing Vitest and UI regression suites. In a loopback dev session run scripts/local-session.mjs for admin and employee with --check. The admin test persists a department, rejects an invalid RM, creates an employee using the same number after rollback, verifies reload and rejects a duplicate. The employee test verifies 403 on the directory and department listing. Browser checks intentionally add synthetic records to the local database. In production-mode preview repeat the existing --production suite and verify local fixture cookies are denied.

# Step 5 private-document acceptance

Use the isolated fixture runner in LOCAL_MVP.md. Before scan, an owner's download and a reviewer's release must fail. After fixture-clean ingestion, download must still fail until an independent designated reviewer approves. A second release must fail. The owner must receive the exact synthetic bytes. An unrelated Leadership identity must be denied. Uploading a replacement must immediately block the previous version. Disposable SQLite tests also reject mismatched or stale results and confirm failed and threat outcomes cannot enter review.

Use QA_HANDOFF.md for the cross-module scenarios. Record independent manual results separately from automated local results.

## Continuation acceptance

- Retry a synthetic PDF with its original upload key. Expect one document version, one scan job and one quarantine event. Reusing the key with different content returns 409. Three disposable tests cover interruption, metadata rollback/retry and supersession.
- Edit an employee designation. Replay the original edit and expect 409. Check the selected employee's reporting manager, assignments, checklist, time, leave and authorized history. Employee access to the administrative editor API returns 403.
- Search an approval queue by employee or date, change sort and advance a page. The same actor scope must apply to rows, result count and decisions.
- Adjust an existing synthetic grant after PTO has been consumed. Reductions below committed days must fail. The grant and adjustment history must agree after retry.
- Return, resubmit and approve a timesheet. The employee sees the transition sequence. Filter time entry reporting by employee, date and status and reconcile detail minutes with the totals.
- Inspect private storage as an Admin holding reviewer permission. Check the page totals and document IDs without exposing object keys. Verify employee denial.
- Sign out of a signed loopback session. The next protected request must be denied.

For migration 0025, submit an onboarding item as its owner. It should leave the employee action list while awaiting review. Return it with a correction, confirm it appears again, resubmit it and verify it once as a separate Admin. Calendar edits should show the working weekdays, reviewer and revision with the prior version retained. For 0026, use the request ID of a successful master edit to find the single audit row and its resource reference. For 0027, check that a new notification links to the matching authorized workflow and remains private to its recipient.

For 0028, open Workflow history after completing a checklist submit, return, resubmit and review journey. Check the recorded order and UTC times. A different employee who neither owns the item nor acted on it must see no events for that record. Legacy records retain their existing audit evidence. No retrospective timeline entries are inferred.

## Audit, permissions and operational reports

| Scenario | Expected result |
|---|---|
| Apply as employee, approve as the assigned reviewer and search Admin history by leave ID | Two ordered events show their own actors and distinct request IDs. Filtering by either request returns that operation. Ordinary employee audit access returns 403. |
| Filter approved leave by employee and date. Compare summary, rows and downloaded CSV | Persisted approved working days reconcile. Export has a request-correlated audit event. Employee export returns 403. |
| Filter workforce, allocations, adjustments, missing mandatory weeks and onboarding | Report-specific dates, statuses and totals appear. Project/customer apply to allocations. Empty results display explicitly. |
| Open Account as employee, then attempt to POST a role assignment | Only own permissions are visible. Employee POST is denied and Admin has no mutation endpoint. |
| Inspect older history and scanner results | Missing historical request IDs stay empty. Scanner results show job/version provenance. Free-text reasons and private document contents are absent from change metadata. |
| Trigger duplicate organization creation in disposable migration test | Database rolls back context and mutation. Next successful request records its own actor and correlation. |

Keyboard check for Ankita: operate report selection and filters, open resource history, clear filters and confirm focus and visible results at narrow width. Independently assess screen-reader announcements and both themes.

## Step 5B sidebar regression

Run node scripts/check-workspace-routes.mjs http://127.0.0.1:5173 on a signed-fixture development server with local synthetic data. It checks every role-visible destination through navigation and reload, both themes, narrow/desktop widths, mobile keyboard focus, role denials, browser error events, contact persistence, calendar estimate and a complete cross-role checklist. See STEP_5B_QA.md for complementary manual scenarios and expected results.
