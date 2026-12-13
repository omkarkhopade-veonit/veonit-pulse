# Implemented access

| Actor | Server-enforced access |
|---|---|
| Anonymous | Health and session discovery. Workforce records require authentication. |
| Active employee | Own profile/contact, organization reporting history, assignments, tasks, inbox, time, leave, document submissions and eligible publications. |
| Internal RM | Assigned timesheet submissions and assigned leave requests. Self-review is denied. |
| Leadership | Leave review requires the Leadership role and a matching department grant. Timesheet review requires independent RM authority. |
| Document reviewer | Explicit reviewer grant for document metadata and correction. Owner self-review is denied. Downloads require verified status and ownership or reviewer authority. |
| Admin | Directory and organization management, onboarding, customer/project/assignment management, calendars, annual grants, publications, aggregate reports and recent audit. Approval operations enforce their own grants. |

Production identity requires a signed Access assertion with configured issuer and audience and an active corporate employee. The development adapter accepts only the reserved signed loopback fixtures. See SECURITY_REVIEW.md.
