# Identity decision for leadership

The PRD specifies corporate Cloudflare Access OTP. On 17 December at 24:54–26:22 leadership discussed employee invitations, password creation and confirmation, later password changes and possible RM provisioning.

| Choice | What employees do | What needs approval |
|---|---|---|
| A · Corporate OTP and invitation onboarding | HR provisions the employee, an invitation directs them to Pulse and Access verifies their corporate mailbox. Pulse checks the signed identity, active record and roles. | Infrastructure owner confirms Access policy, capacity, issuer, audience, corporate domain and session lifetime. HR confirms invitation expiry, resend and offboarding. |
| B · Managed password activation | A provider handles one-use activation, matching password fields, MFA, changes, recovery and session revocation. Pulse accepts a verified provider identity. | Sanjay confirms passwords are mandatory. Security and infrastructure select a provider, approve identity mapping, protected callbacks, migration, replay controls, recovery and cost. |

Recommendation is A pending a decision. Keep passwords outside Pulse. Neither live delivery nor activation is verified. The local invitation preview records a capture only. Continue denying public registration, external identities and unapproved RM creation. Separately decide Admin fallback scope, absence evidence, start and expiry, revocation and self-approval protection.
