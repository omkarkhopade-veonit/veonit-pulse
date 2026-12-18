# Local security review | 13 December 2026

Signed loopback cookies require a reserved fixture, valid expiry, issuer and audience. Production routes check Cloudflare Access signatures, corporate domain and active database membership. The production-preview regression presents a valid local Admin token and expects 401. The production artifact check found no .dev.vars in the Worker bundle directory.

Server-side access restricts records by owner, assigned RM, explicit Leadership department scope, Admin or designated document reviewer. Local tests exercised anonymous requests, invalid claims, cross-origin writes, cross-owner contacts and notifications, forbidden reviews, locked documents and replayed decisions. Private PDF uploads remain quarantined. Tests use synthetic bytes; file signature checks do not provide malware scanning.

Runtime dependency audit reported zero vulnerabilities. Full npm audit reported four moderate findings through drizzle-kit's development-only esbuild chain. The suggested forced downgrade is breaking. Track a supported remediation and keep tooling loopback-only.

Remaining release checks include live Access configuration and revocation, rate limits, scanner and release authorization, historical permission changes, operational monitoring, least privilege for administrative grants, R2 orphan reconciliation and restore rehearsal. Independent security review and restricted QA remain outstanding.

## Step 5 document boundary

A trusted future adapter would write a result to the private database. The scanner label is descriptive. Database writer access is the trust boundary and must never be granted to browser accounts. No scanner is connected. Quarantined historical uploads without jobs need a controlled rescan. Writes and review events share the database transaction. Owner or designated reviewer is required at download. Storage bytes must match the job digest. Recovery and orphan reconciliation remain open.

The current full audit identifies GHSA-67mh-4wv8-2f99 in esbuild <=0.24.2, through drizzle-kit -> @esbuild-kit/esm-loader -> @esbuild-kit/core-utils -> esbuild. npm counts four moderate affected packages. Its suggested downgrade to drizzle-kit 0.18.1 is breaking. Avoid the affected esbuild development server.

The Step 5 document fixture also replaces its own R2 bytes, expects download denial, restores the original bytes, then checks download recovery and review audit history. The runtime-only dependency audit found zero vulnerabilities.

The 14 December local audit workflow carries request IDs and resource references for employee edits, organization maintenance and upload recovery. Older events and other event producers can lack correlation IDs. The issuer key set is cached per issuer and every protected request rechecks the active employee and internal grants. Disposable Miniflare testing confirmed immediate denial after deactivation or last-grant removal, including when a signed local token asserts an Admin role.

## Current grant and audit boundary

Role assignments, Leadership leave department scopes and designated document reviewers are independent records. RM authority additionally requires an applicable reporting relationship. A signed session resolves active internal identity and grants on subsequent requests. Account shows only the holder's inventory, effective Leadership departments, reviewer designation and up to 50 recent grant events. Existing records have no grant expiry field. Grant history starts at migration 0030. Administrative grant mutation has no HTTP endpoint.

Authenticated writes and their audit triggers share a D1 transaction. Database-side changes can have unknown actor and request. Scanner records expose job, version and outcome. Quarantine, approval and digest checks remain mandatory. Download and review of clean fixtures are limited to loopback development. Older events retain missing fields. Authorized exports record row counts and resource identifiers before data leaves the Worker.

Full npm audit reports four moderate findings along drizzle-kit, @esbuild-kit/esm-loader, @esbuild-kit/core-utils and nested esbuild. Runtime audit reports zero. The registry proposes a breaking move to drizzle-kit 0.18.1. Keep local development bound to loopback and track a compatible tooling release.

## 5E · Local verification

GET /api/v1/workforce/team requires the existing active identity and a current RM grant or a Leadership grant with explicit department scope. Roster projects require assignment supervision. Leadership receives scoped pending counts. No additional approval or private document permissions were introduced. The signed ordinary session received 403 on team, the RM received 404 on another person's private document and the inactive session received 401. The production preview rejected a signed development fixture with 401.

Inbox updates bind the server identity. Bulk reads use the displayed upper ID and preserve prior timestamps. Current publications enforce dates, edition and audience. Text downloads and read receipts stay behind access checks. No email, external access or public object URL was added.

Runtime npm audit reported zero. Full audit reported four moderate entries along one development dependency path through drizzle-kit, @esbuild-kit/esm-loader, @esbuild-kit/core-utils and esbuild. Keep development loopback-only. Review a compatible maintained Drizzle Kit release in isolation, compare generated migration SQL and rerun migrations, restore, audit and Worker tests. The forced fix proposes a breaking downgrade to 0.18.1. It was not applied. Wrangler reported an update and CLI migration notice. No tool migration was performed.
