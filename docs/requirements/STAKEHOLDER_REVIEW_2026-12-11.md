# Stakeholder review · 11 December 2026

This register supplements PRD v3.0. The current written assignment resolves ambiguous transcription and supersedes conflicting earlier requirements. All dashboard quantities and document examples are synthetic.

| Confirmed requirement and source | Step 3 implementation | Future delivery |
|---|---|---|
| Internal-only identity and internal RMs (transcript pp. 3–6, 14–16) | Login entry, no registration, no external portal | Admin creates employee with unique number, corporate email, mandatory department and internal reporting relationship. RM assignment may occur at creation or allocation. |
| One login and automatic workspace selection (pp. 10–20) | Default routes fail closed. Separate explicit local preview. | Send official link after Admin registration. Track invitation delivery, idempotency, failures and controlled resend. Step 6 verifies Access OTP identity and signed JWT, active employee, roles and scope on server. Proposed default Admin → Admin, other employees → Employee. Multiple-role preference unresolved. |
| Board and management classified permanently non-billable (pp. 22–27) | Distinct reporting group; excludes management from bench. | Confirm terminology. Classification is independent of role, permissions, assignment and reporting line. |
| Employee greeting, task-centric dashboard (pp. 27–36) | Welcome plus fixture name; no employee scenario control. KPI and full-width list derive from outstanding actions. Onboarding removed from allocation. | Populate tasks from real domain records. A missing PAN card illustrates a possible request only. |
| VeonIT policies (pp. 37–38) | Employee link and planned policy library. Admin placeholder is a technical proposal. | Publish approved policies and authorize viewing and downloading. Confirm ownership and versioning. |
| Evaluate MySQL (written assignment, section 29) | Database-independent application; no provisioning | Compare D1 and approved hosted MySQL in Step 5. |
| Separate development and QA, Ankita tests stable candidate (pp. 44–46) | Branches verified; QA strategy documented | Approve and isolate QA environment before release. |

Internal RMs for customer-site employees must also be authorized VeonIT employees. Customer counterparts may be restricted metadata only. Future reporting records need effective dates, history, delegation, missing/inactive RM exceptions, cycle prevention and prevention of self-approval. Team access covers scoped operations. Confidential documents require separate grants.

## Decisions awaiting approval

Database and MySQL provider; Access capacity and budget; invitation provider; brand assets; management terminology, top-level reporting and timesheet rules; unassigned employee RM and work policy; RM delegation; annual PTO, probation eligibility, carryover and lapse; mandatory document checklist, scanning and retention; policy publication owner; QA hostname, infrastructure funding and production release authority.
