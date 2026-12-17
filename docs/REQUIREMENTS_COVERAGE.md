# Step 4 requirements coverage | 13 December 2026

The committed assessment at 6808bea was 17/100. The recovered worktree and continuation together earned another 63 points. Values below are engineering estimates against the assignment weights. Credit requires an exercised local acceptance criterion. Evidence comes from scripts/check-workflows.mjs unless another check is named. The two local scores use the same conservative threshold.

| ID / status | Weight | Verified points and acceptance evidence | Implementation | Outstanding |
|---|---:|---|---|---|
| F01 Foundation - completed locally | 8 | 8: integrated Worker, React, typed API and build (4), migrations and repeatable seed (3), clean SQLite migration and local backup/restore integrity check (1) | migrations/0000-0014, worker/, scripts/check-migrations.py, check-ui.mjs | Managed D1 restore and production engine approval |
| A01 Access - partial | 12 | 8: signed loopback identities (2), role and active account resolution (2), owner/RM/reviewer controls (2), invalid token and normal build fixture rejection (1), cross-origin write denial (1) | worker/modules/workforce.ts, check-ui.mjs | Live corporate OTP, grant administration, offboarding/session lifecycle |
| E01 Employees and onboarding - partial | 14 | 11: employee creation, mandatory department, RM and invitation (4), search/edit/deactivation (2), contact and checklist review (2), new-hire templates retained after retirement (1), revision-controlled local capture/resend (1), locations (1) | directory.ts, onboarding.ts, administration.ts and matching React features, local-session.mjs | Delivery provider, complete employee profile and organization maintenance |
| C01 Allocation and RMs - partial | 12 | 10: customer/project creation (2), allocation and RM assignment (2), integrity and non-billable management exclusion (2), relief/history/reassignment (2), guarded archival (1), versioned organizational reporting history (1) | allocations.ts, operations.tsx, 0002, 0010, 0012 | Delegation, scheduled organizational RM changes and exceptions |
| D01 Documents - partial | 8 | 5: private local upload/versioning (2), correction and replacement (1), quarantine download denial (1), required category and missing/submitted status (1) | documents.ts/tsx, 0006, 0011 | Scanning, clean-file review/release, retention and recovery |
| L01 Leave - partial | 14 | 11: schedule and holiday resolution (2), application/reservation and insufficient balance (2), overlap prevention and RM rejection (2), calendar/grant administration (2), Leadership scope and atomic approval (1), concurrent reservation/decision and readback of journal (2) | leave.ts/tsx, 0005, 0009 | Versioned HR policy, eligibility, carryover, lapse and unassigned staff handling |
| T01 Time - partial | 12 | 10: validated entries/drafts (2), submission and routing (2), return/resubmission (2), approval/locking (2), billable/internal separation (1), effective optional/required project rule and snapshot (1) | time.ts/tsx, allocations.ts, 0004, 0013 | Split-manager weeks, deadline and target exceptions |
| W01 Workspaces - partial | 10 | 9: workforce and department totals (2), actionable checklist/document/review tasks (2), publication and receipts (2), notifications (1), signed workspace selection and greeting (1), authorized policy download and archive revocation (1) | account.tsx, overview.ts/tsx, publications.ts, bulletins.tsx | Complete dashboard navigation and comprehensive pending-task history |
| R01 Reports and audit - partial | 5 | 4: workforce counts (1), leave/time aggregation (1), year-filtered export readback (1), restricted audit events (1) | administration.ts/tsx, overview.ts | Broader event coverage, retention and approved reporting catalog |
| Q01 QA and release - partial | 5 | 4: 14 unit/middleware cases and build (1), development and production route checks (1), signed DB/R2 workflows including races (1), mobile overflow, control naming, focus and role regression checks (1) | scripts/check-*.mjs, scripts/local-session.mjs, docs/ui-review/phase-1-step-4 | Independent accessibility, security and Ankita's restricted QA |

**Local functional implementation: 80/100. Verified requirements coverage: 80/100. Production readiness: 0/5 approved release gates (0%).** Release gates cover identity, data/storage, security, recovery and QA/release. The local SQLite restore uses synthetic data. Live Access, remote D1, remote R2, invitation delivery and managed recovery remain unverified.

## Step 5 interim reassessment

D01 earns one additional point for exercised clean-fixture review and private release on local D1/R2 (scripts/check-document-release.mjs). D01 is now 6/8. All other rows retain their original scores and weights. Overall 81/100, previously 80/100. No point awarded for a live scanner. Production gates remain 0/5. The matrix combines local and externally dependent criteria without individual weights for all outstanding items, so a local-only percentage cannot be derived from these weights alone.

## Final continuation assessment, 14 December 2026

The original weights below sum to 100. The local ceiling is an engineering allocation within each original row. It keeps incomplete local points in the denominator. Eight points require external enablement or an HR decision: live OTP (1), invitation delivery (1), delegated approval authority (1), operational scanner and retention (1), PTO eligibility and year-end policy (2), time exceptions and deadlines (1), and independent restricted QA (1). Managed recovery and production engine selection remain separate release gates under the original foundation row, which already earned all eight local points.

| Module | Original weight | Local ceiling | Verified | Evidence and residual work |
|---|---:|---:|---:|---|
| Foundation | 8 | 8 | 8 | Additive migrations, integrity checks, repeatable seed and disposable restore |
| Access | 12 | 11 | 10 | Signed logout, invalid signature, active-account and grant revalidation, role and owner denials. Grant administration remains open |
| Employees and onboarding | 14 | 13 | 13 | Persisted employment and organization edits, stale-write denial, scoped record context, archive controls. Provider delivery remains external |
| Customers, projects and RMs | 12 | 11 | 11 | Dependency-aware maintenance, searchable allocation history, organizational RM history and authorized routing-exception monitoring. Scheduled RM policy and delegation remain open |
| Private documents | 8 | 7 | 7 | Version-bound release, recover-to-quarantine, checksum enforcement, missing object, failed write, retry, metadata rollback, restored private download |
| Leave | 14 | 12 | 12 | Atomic reservations and decisions, entitlement adjustment conflicts, calendar edits, immutable leave dates. Company entitlement rules remain open |
| Timesheets | 12 | 11 | 11 | Decision timeline, one winner in concurrent approval, whole-week routing guard and effective-dated target snapshot |
| Workspaces | 10 | 10 | 10 | Database-backed KPI, allocation, manager, holiday and publication views. Migration 0028 records owner/actor-scoped workflow events. Signed checks exercised checklist assignment, submission, correction, resubmission, completion and unrelated-account denial |
| Reports and audit | 5 | 5 | 4 | Authorized filtered entry detail and CSV, aggregate reconciliation, paginated audit. Broader event correlation and final reporting catalog remain open |
| QA and release | 5 | 4 | 4 | Local signed Edge, Worker/D1/R2, six-width and preview tests. Independent QA remains external |

**Overall 90/100, up from 81/100. Estimated weighted local coverage 90/92 (97.8%). Production release gates approved: 0/5.** This is a weighted evidence assessment, not a percentage of screens, tests or production readiness. A local ceiling does not imply that every subcase in an awarded row has independent QA sign-off. The two unearned local points are grant administration and broader audit/report coverage. Historical task events before migration 0028 are not reconstructed. Time-derived overdue indicators use effective assignments and saved submissions. They do not prove that a user viewed a task.

## Final local gap closure, 14 December 2026

Working candidate 1.0.0 is based on develop 8fb2787 (phase-1-step-5-wip-90). Migrations 0029 and 0030 add transient transaction context and event producers. Admin search supports exact actor, action, resource, request and inclusive UTC dates across current and historical records. Scanner events identify the job and version. Database-side changes without an authenticated request retain their provenance. The employee Account view shows the holder's own current grants and recent recorded changes.

Six additional Admin operational reports cover workforce, allocations, leave, PTO adjustments, missing mandatory weekly submissions and onboarding. Filters and CSV use the same query. Admin exports of totals, entries and operational rows record the request before delivery. Employee start date and assignment start date drive the respective date filters. Department is current. Compliance covers the previous completed workweek.

Reports and audit increases from 4/5 to 5/5 for local coverage, supported by the persisted leave transaction, filtered CSV reconciliation and two-event resource trace. All other weights and scores stand. Overall 91/100. Estimated local coverage 91/92 (98.9%). The remaining local point is Access grant administration. Its implementation requires an approved authority matrix. The previous eight externally dependent points stay outside the local denominator. Independent report-catalog acceptance and live security and recovery evidence remain open. Release gates remain 0/5.

## Step 5B evidence, 17 December 2026

The previous 91/100 and 91/92 figures were weighted implementation estimates. The old smoke test explicitly accepted placeholders. It did not verify that signed users could operate each feature through the sidebar. We retain the original weights and award no extra points for mounting existing workflows. The current browser measure is 47 passed role/route combinations across 26 distinct signed paths (15 Admin, 10 ordinary Employee, plus the scoped team-approvals path). Each combination was navigated, reloaded and checked at desktop and mobile widths in both themes. See STEP_5B_QA.md for covered actions, conditions and external blockers. A loaded screen and a verified representative workflow do not certify every PRD field or policy. Production gates remain 0/5.


## 17 December review · Step 5C

Use [the timestamped matrix](LEADERSHIP_REVIEW_17_DEC_2026.md) and [case results](MANUAL_TESTING_GUIDE_5C.md) for current evidence. Signed lifecycle and dashboard drill-downs VERIFIED THROUGH UI. Exhaustive non-lifecycle selector verification and consolidated leave management PARTIALLY IMPLEMENTED. Password lifecycle, RM creation scope and Admin fallback BLOCKED BY DECISION. Earlier scores do not represent release readiness.
