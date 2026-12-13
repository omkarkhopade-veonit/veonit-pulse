# Run the persisted local checkpoint
From the repository root in PowerShell, use Node 24, npm and Microsoft Edge:
```powershell
npm.cmd ci
npm.cmd run cf-typegen
npm.cmd run db:migrate
npm.cmd run db:seed
node scripts/local-session.mjs init
npm.cmd run dev -- --host 127.0.0.1 --port 5276
```
Initialize the key once. The initializer refuses to overwrite existing .dev.vars; preserve all existing settings. In another terminal:
```powershell
node scripts/local-session.mjs admin http://127.0.0.1:5276
node scripts/local-session.mjs employee http://127.0.0.1:5276
npm.cmd test
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 5279
```
The launcher opens /account with an in-memory browser cookie valid for ten minutes. Close the page to end the launcher. Append --check for automated synthetic smoke tests. The old /dev/preview remains a separate demonstrator; its database status label reflects the original preview and is not a probe of the new authenticated account. Use db:generate after schema changes. Never pass --remote.

## December 13 verification commands

Use the existing .dev.vars or initialize once with node scripts/local-session.mjs init. Start development with the following commands after local migrations and synthetic seed.

```powershell
$env:VITE_PULSE_PREVIEW='1'
npm.cmd run dev -- --host 127.0.0.1 --port 5276
```

Run these from a second PowerShell window. Workflow tests create persistent synthetic records in local D1/R2.

```powershell
python scripts/check-migrations.py
node scripts/check-workflows.mjs http://127.0.0.1:5276
node scripts/check-ui.mjs http://127.0.0.1:5276
node scripts/local-session.mjs admin http://127.0.0.1:5276 --check
node scripts/local-session.mjs employee http://127.0.0.1:5276 --check
node scripts/local-session.mjs leadership http://127.0.0.1:5276
```

Stop development with Ctrl+C. In the preview shell run:

```powershell
Remove-Item Env:VITE_PULSE_PREVIEW -ErrorAction SilentlyContinue
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 5279
```

In the second shell:

```powershell
node scripts/check-ui.mjs http://127.0.0.1:5279 --production
npm.cmd audit
npm.cmd audit --omit=dev
```

Step 5 requires migration 0015. Run python scripts/check-document-scans.py for disposable scan-result checks. Against a seeded loopback instance, run node scripts/check-document-release.mjs http://127.0.0.1:5276. It creates a uniquely named synthetic category and submits a fixture result scoped to the newly uploaded bytes.
