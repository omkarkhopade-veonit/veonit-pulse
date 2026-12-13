# Local persistence

Wrangler applies SQL migrations in numeric order to the local D1 binding DB. Drizzle defines the initial master schema. Migrations 0002 onward contain hand-written SQLite constraints, triggers and business tables. Inspect the migration sequence before generating future Drizzle migrations.

| Migration | Data and integrity |
|---|---|
| 0000-0002 | Employees, locations, departments, roles, customers, projects, assignments, organizational reporting, invitations and audit. Enforces assignment overlap, open-assignment uniqueness, internal manager and management eligibility. |
| 0003-0004 | Targeted publications, receipts, weekly timesheet snapshots and revisions. |
| 0005-0006 | Calendars, holidays, annual grants, leave requests and balance/overlap trigger. Document categories, independent reviewer grants and private R2 version metadata. |
| 0007-0008 | Contacts, onboarding items, notifications and invitation revisions. Synthetic capture writes message and audit in the same D1 batch. |
| 0009 | Explicit Leadership department scope and request journal. Existing paid requests receive balancing journal entries. Reservation and decision triggers participate in the request transaction. |
| 0010-0011 | Project/customer archival, time/document audit and employee-specific document requirements. |
| 0012-0014 | Versioned organizational RM history, immutable dated project timesheet rules and new-hire checklist templates. Existing reporting lines keep an unknown historical start. |

Local D1 and R2 use synthetic state. Upload uses a private generated object key and compensating deletion if metadata persistence fails. Runtime crash reconciliation remains open. python scripts/check-migrations.py verifies clean initialization, repeated seed, foreign keys and SQLite backup/restore.
