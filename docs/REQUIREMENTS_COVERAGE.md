# Accelerated MVP coverage · local checkpoint

Credit is earned for an exercised acceptance criterion. Schema-only tables, the original dashboard fixtures and planned screens earn no business-workflow credit. Weights follow the assignment. This is an implementation assessment, not stakeholder acceptance.

| ID / area | Weight | Verified credit | Acceptance completed and evidence | Remaining |
|---|---:|---:|---|---|
| F01 Foundation | 8 | 7 | Existing Worker/React integration (4), local migrations and repeatable seed (3). Schema, db scripts, health and builds verified. | Full schema evolution and DB integrity suite (1) |
| A01 Access | 12 | 4 | Signed local users resolve against D1 (2); own account, Admin restrictions and production rejection (2). local-session and production test. | Live Access identity lifecycle, role/scope/field matrix (8) |
| E01 Employee/onboarding | 14 | 4 | Directory list and atomic employee creation with RM, grant and queued invitation (3); department create/list (1). Edge create/reload, invalid manager and duplicate tests. | Edits, deactivation, personal records, full onboarding, delivery and resend (10) |
| C01 Customers/projects/allocations/RMs | 12 | 0 | Seed and schema only; new-employee reporting line credited under E01. | Effective-dated CRUD and historical integrity (12) |
| D01 Documents | 8 | 0 | No business endpoint | Private object lifecycle and verification (8) |
| L01 Holiday/PTO/leave | 14 | 0 | No business endpoint | Calendars, balances, policy versions, ledger and approval workflows (14) |
| T01 Timesheets | 12 | 0 | No business endpoint | Entries, submission, corrections, scope and locking (12) |
| W01 Workspace services | 10 | 0 | Synthetic demonstrations only | DB-backed dashboards, tasks, policies, notices and notifications (10) |
| R01 Reports and audit | 5 | 0 | Creation writes an audit event; independent reporting verification pending | Reporting, complete event coverage, scoped exports (5) |
| Q01 QA | 5 | 2 | Local regression, build and role browser checks (2) | Cross-module coverage, QA candidate and operational acceptance (3) |

**Verified local functional coverage: 17/100. Verified requirements coverage: 17/100.** Both figures use the same conservative evidence threshold. Production readiness: 0 of 5 release gates approved (identity, data/storage, security, recovery, QA/release).
