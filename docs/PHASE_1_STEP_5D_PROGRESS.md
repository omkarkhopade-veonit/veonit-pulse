# Step 5D · 17 December 2026
Clean develop baseline 2ce88be. Existing demo PID 4440 on 5280. Reviewed source requirements, 5C evidence, roles and both screenshots. Stakeholder requested missing new-joiner documents and dedicated leave management. Guided onboarding and tabs are implementation choices. Preserve missing joined_on values and the existing approval and document release controls. Next implement profile and onboarding.

## Profile
Directory now separates summary/history from editing. View uses dateText for joined_on and edit retains the ISO value. New flow.tsx provides status and modal styles. Updated lifecycle and workflow locators. Browser checks pending. Next connect onboarding and documents.

## Onboarding and documents
Added scoped progress aggregation, dashboard guidance, onboarding search and document requirement/history UI. Existing release, recovery, private storage and checklist transitions remain in force. Next implement leave screens and test signed workflows.

## Leave and session scope
Added Admin ledger, approval dialogs, personal cards and calendar estimate. Existing reservation and scope SQL governs decisions. Reference fields include search for large sets. Demo session limited to D5 plus eight digits, matching synthetic email, name, employee-only grant and demo marker. Next test the same employee across all roles.

## Cross-workspace proof
D501103290 completed on 5281 after resuming intermediate runs. Both document versions, two requests, approved sheet, relief, deactivation and FK check passed. Verified inactive fixture denial. Fixed link contrast, stale review navigation in the test, loading captures and singular day labels. Existing signed regression and 47 route combinations passed. Next repeat with fresh number, verify build and inspect captures.

## Continuation · fresh verification
Recovered develop 2ce88be with the 5D changes in place. Earlier fresh run D501458167 passed. Extended node scripts/check-5d.mjs passed without resumption for D516162879 on 5281. Verified the manual launcher via --demo --verify with the exact employee, a real one-page synthetic PDF, two bound clean fixture outcomes, correction then release, contact revision, UI and journal reservations and releases, approved sheet lock, reports, inactive history, access denial and full category reconciliation. Previously approved 5C regression passed with VN-197571. All three stores have 32 migrations through 0031, integrity OK and no FK failures. All 18 demo inspection queries and 11 employee-specific queries passed. Next verify final build, preview, desktop/mobile evidence, guides and launch sessions.

## Final evidence and handoff

Fresh full run D516352125 passed on 5281, including manual signed launcher verification, approved lock and restored totals. 18 numbered captures and 5 supplemental files in docs/ui-review/phase-1-step-5d. Checked all route thumbnails in light desktop and dark mobile and the final captures. Corrected narrow table wrapping with labeled mobile rows. Retested the matrix (15 Admin, 10 Employee, 11 RM, 11 Leadership). Typegen, tsc, lint, build, 16 tests, scan 5, recovery 3, migrations, local restore, FK and integrity checks, document release, signed business workflow, 5C regression, dev 5276 and built preview 5279 passed. Preview denied fixture authentication. Production integration remains unverified. Local 5280 verified all four role launchers. Repeated the seed only in the qa store. Final guides are MANUAL_TESTING_GUIDE_5D.md, LEADERSHIP_DEMO_5D.md, IDENTITY_DECISION_5D.md and DATABASE_AND_WORKFLOW_GUIDE.md.

Earlier retries included a temporary server with a closed output pipe, Windows text encoding, a Vite lock on the separate smoke server, a selector timeout, a stale approval queue, an initially incorrect scan digest column and hidden report section. Fixed these and repeated the affected runs. A previous API test expected prohibited reactivation. It now verifies deactivation on a separate synthetic employee and requires 409 on reactivation. No access rule was loosened. Latest build warns about a 524.28 kB client chunk. Runtime audit clean, full audit four moderate development findings. Full-duration rehearsal, exhaustive save checks for ancillary forms, formal accessibility sign-off and production gates remain open.

Next task is stakeholder rehearsal using the 5D handbook. Obtain approval before the next milestone. No deployment, Git checkpoint or identity migration performed.
