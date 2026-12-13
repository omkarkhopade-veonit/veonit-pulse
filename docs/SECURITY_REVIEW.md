# Local security review | 13 December 2026

Signed loopback cookies require a reserved fixture, valid expiry, issuer and audience. Production routes check Cloudflare Access signatures, corporate domain and active database membership. The production-preview regression presents a valid local Admin token and expects 401. The production artifact check found no .dev.vars in the Worker bundle directory.

Server-side access restricts records by owner, assigned RM, explicit Leadership department scope, Admin or designated document reviewer. Local tests exercised anonymous requests, invalid claims, cross-origin writes, cross-owner contacts and notifications, forbidden reviews, locked documents and replayed decisions. Private PDF uploads remain quarantined. Tests use synthetic bytes; file signature checks do not provide malware scanning.

Runtime dependency audit reported zero vulnerabilities. Full npm audit reported four moderate findings through drizzle-kit's development-only esbuild chain. The suggested forced downgrade is breaking. Track a supported remediation and keep tooling loopback-only.

Remaining release checks include live Access configuration and revocation, rate limits, scanner and release authorization, historical permission changes, operational monitoring, least privilege for administrative grants, R2 orphan reconciliation and restore rehearsal. Independent security review and restricted QA remain outstanding.
