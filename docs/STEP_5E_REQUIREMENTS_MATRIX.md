# Step 5E verification · 18 December 2026

Local Edge and Workers only. The case numbers follow the assignment. A database result includes a linked D1 assertion in the same lifecycle. UI status means the interaction was observed without a dedicated readback assertion for that result. API status includes the protected scan command with D1 evidence. Negative cases passed by denying the operation. Navigation alone is excluded.

5C uses scripts/check-lifecycle.mjs and VN-654903. 5D used D513781404. 5E used scripts/check-5d.mjs with PULSE_5E=1 on two new hires, D513897492 and D514257358. Restart and grid used scripts/verify-5e.mjs through the same entry point on 5281. All numbers are generated synthetic references.

| Case | Action | Status | Evidence and result |
|---|---|---|---|
| 01 | Directory · Create employee | VERIFIED THROUGH UI AND DATABASE | 5E · One active employee and invitation pending |
| 02 | Directory · Search new hire | VERIFIED THROUGH UI | 5E · Only the intended profile opens |
| 03 | Directory · Edit employee | VERIFIED THROUGH UI AND DATABASE | 5E · Software Engineer II and 555-0165 persist |
| 04 | Directory · Read back saved data | VERIFIED THROUGH UI AND DATABASE | 5E · Values agree with the saved fields |
| 05 | Directory · Reject duplicate | VERIFIED THROUGH UI | 5C · Both collisions give distinct validation messages |
| 06 | Directory · Assign manager | VERIFIED THROUGH UI AND DATABASE | 5E · The reporting relationship points to Karan |
| 07 | Onboarding · Assign requirements | VERIFIED THROUGH UI AND DATABASE | 5E · Employee sees the checklist and document requirement |
| 08 | Identity · Open new hire session | VERIFIED THROUGH UI | 5E · Employee dashboard opens with first-login actions |
| 09 | Onboarding · Complete onboarding | VERIFIED THROUGH UI AND DATABASE | 5E · Complete with no outstanding onboarding tasks |
| 10 | Documents · Upload synthetic PDF | VERIFIED THROUGH UI AND DATABASE | 5E · Version one enters quarantine |
| 11 | Documents · Scan fixture | VERIFIED THROUGH API ONLY | 5E · Clean scan allows HR review only |
| 12 | Documents · Request correction | VERIFIED THROUGH UI AND DATABASE | 5E · Employee sees Correction Required |
| 13 | Documents · Replace document | VERIFIED THROUGH UI AND DATABASE | 5E · A second version reaches review |
| 14 | Documents · Verify document | VERIFIED THROUGH UI AND DATABASE | 5E · Verified with two recorded clean scan outcomes |
| 15 | Customers · Create customer | VERIFIED THROUGH UI AND DATABASE | 5E · Saved customer is selectable |
| 16 | Projects · Create project | VERIFIED THROUGH UI AND DATABASE | 5E · Project references the selected customer |
| 17 | Allocation · Assign employee | VERIFIED THROUGH UI AND DATABASE | 5E · Employee sees the project and D1 has one assignment |
| 18 | Allocation · Reject overlap | VERIFIED THROUGH UI | 5C · 400 and no overlapping assignment |
| 19 | Calendar · Verify applicable holiday | VERIFIED THROUGH UI | 5E · Christmas Day appears in December on the applicable list |
| 20 | Leave · Apply for paid leave | VERIFIED THROUGH UI AND DATABASE | 5E · One working day reserved |
| 21 | Leave · Approve request | VERIFIED THROUGH UI AND DATABASE | 5E · One day used and reservation cleared |
| 22 | Leave · Reject second request | VERIFIED THROUGH UI AND DATABASE | 5E · Reservation released with zero consumption |
| 23 | Leave · Reconcile balance | VERIFIED THROUGH UI AND DATABASE | 5E · One paid day available, one approved and one rejected |
| 24 | Leave · Prevent overflow | VERIFIED THROUGH UI | 5E · 400 and no request saved |
| 25 | Time · Save draft | VERIFIED THROUGH UI AND DATABASE | 5E · Five days and 40 hours retained |
| 26 | Time · Submit week | VERIFIED THROUGH UI AND DATABASE | 5E · Submitted and routed to Karan |
| 27 | Time · Return for correction | VERIFIED THROUGH UI AND DATABASE | 5E · Returned state with employee-visible feedback |
| 28 | Time · Resubmit | VERIFIED THROUGH UI AND DATABASE | 5E · Updated lines and submitted state |
| 29 | Time · Approve week | VERIFIED THROUGH UI AND DATABASE | 5E · Approved decision persisted |
| 30 | Time · Check approved lock | VERIFIED THROUGH UI | 5E · Disabled day entries and no Submit week |
| 31 | Announcements · Create announcement | VERIFIED THROUGH UI AND DATABASE | 5E · Draft exists |
| 32 | Announcements · Publish | VERIFIED THROUGH UI AND DATABASE | 5E · Current publication exists |
| 33 | Announcements · Read announcement | VERIFIED THROUGH UI | 5E · Applicable announcement is visible |
| 34 | Notifications · Read alerts | VERIFIED THROUGH UI AND DATABASE | 5E · Zero unread workflow rows and separate announcement notices |
| 35 | Policies · Publish and access policy | VERIFIED THROUGH UI AND DATABASE | 5E · Authorized download contains the saved policy text |
| 36 | Reports · Reconcile leave report | VERIFIED THROUGH UI AND DATABASE | 5E · Two rows and total two days across both states |
| 37 | Reports · Export filtered report | VERIFIED THROUGH UI | 5E · Two records for this number only, approved and rejected |
| 38 | Audit · Trace events | VERIFIED THROUGH UI AND DATABASE | 5E · Leave approval appears with trace history |
| 39 | Allocation · Relieve employee | VERIFIED THROUGH UI AND DATABASE | 5E · Inclusive end date retained |
| 40 | Directory · Deactivate | VERIFIED THROUGH UI AND DATABASE | 5E · Employee inactive and audit retained |
| 41 | Identity · Deny inactive session | VERIFIED THROUGH API ONLY | 5E · 401 |
| 42 | History · Retain historical data | VERIFIED THROUGH UI AND DATABASE | 5E · Version two visible and both versions, leave and week retained |
| 43 | Dashboard · Reconcile workforce | VERIFIED THROUGH UI AND DATABASE | 5E · 12 active in QA with groups 5, 2, 4 and 1 |
| 44 | Scope · Check reporting manager | VERIFIED THROUGH UI AND DATABASE | 5E · Scoped roster and 404 for private document |
| 45 | Scope · Check Leadership | VERIFIED THROUGH UI AND DATABASE | 5E · Only granted department and no RM roster |
| 46 | Scope · Reject unauthorized API | VERIFIED THROUGH API ONLY | 5E · 403 on both |
| 47 | Persistence · Restart QA | VERIFIED THROUGH UI AND DATABASE | Restart · Document v2 visible, two versions and approved week retained |
| 48 | Responsive · Check mobile and themes | VERIFIED THROUGH UI | 5C + grid · No page overflow and profile dialog fits |

## Beyond the 48 cases

| Module | Status | Boundaries |
|---|---|---|
| Admin overview | VERIFIED THROUGH UI AND DATABASE | Active groups, specialty, projects, new hires, pending documents and required weeks. Four missing weeks on 18 Dec in QA. |
| Calendar administration | VERIFIED THROUGH UI AND DATABASE | Separate customer, annual calendar, future publish, rename, archive and two revisions. |
| Settings | VERIFIED THROUGH UI | Permission summary and configuration links. Existing signed suite covers target controls. No role editor added. |
| Shared controls | PARTIALLY IMPLEMENTED | Theme, keyboard, mobile, shared queues, badges and dialogs exercised. Native selectors remain on some forms. Unsaved time confirmation covers week changes and browser unload. In-app links can still discard edits. |
| Organization | PARTIALLY IMPLEMENTED | Department, location, customer and project records have existing management controls. Designation and specialty remain employee fields. No independent taxonomy archive. |
| Publications | VERIFIED THROUGH UI AND DATABASE | Text editions, effective dates, employee receipt and download. Receipt totals are informational. No legal acknowledgement implied. |
| Policy category taxonomy | NOT IMPLEMENTED | Current publication kinds distinguish announcements and policies only. |
| Project contractual dates, leave-adjusted targets, probation, carryover and multi-manager submissions | BLOCKED BY BUSINESS DECISION | Existing date-effective assignments, policy settings and routing checks retained. |
| Production identity, scanning and delivery | BLOCKED BY EXTERNAL INTEGRATION | Local fixtures and captured invitations only. |

See [manual steps](MANUAL_TESTING_GUIDE_5E.md), [QA cases](QA_TEST_CASES_5E.csv), [visual evidence](ui-review/phase-1-step-5e/) and [progress](PHASE_1_STEP_5E_PROGRESS.md).
