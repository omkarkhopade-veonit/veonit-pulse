# Run the persisted local checkpoint
From the repository root in PowerShell, use Node 24, npm and Microsoft Edge:
```powershell
npm.cmd run cf-typegen
npm.cmd run db:migrate
npm.cmd run db:seed
node scripts/local-session.mjs init
npm.cmd run dev -- --host 127.0.0.1 --port 5276
```
Use npm.cmd ci only for a fresh checkout without dependencies. Initialize the key once. The initializer refuses to overwrite existing .dev.vars; preserve all existing settings. In another terminal:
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

## Windows verification

Use Node 24 and the existing dependencies. In the repository, inspect the loopback listener before starting Vite:

~~~powershell
Get-NetTCPConnection -State Listen -LocalPort 5276 -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort,OwningProcess
npm.cmd run db:migrate
npm.cmd run db:seed
$env:VITE_PULSE_PREVIEW='1'
npm.cmd run dev -- --host 127.0.0.1 --port 5276 --strictPort
~~~

Reuse a healthy Pulse server on this port. Run the fixture initializer only when .dev.vars is absent. Stop a manually started server with Ctrl+C in its original console. If Vite reports a lock, inspect the PID it prints and its command line. A locked native dependency during npm ci usually requires closing the owning project's dev or preview server before retrying. Keep unrelated processes and the local database intact.

The Windows test runner reuses a listening Pulse server and otherwise launches its own hidden server. Its finally block stops the process tree it launched.

~~~powershell
python scripts/check-migrations.py
python scripts/check-upload-recovery.py
python scripts/check-local-restore.py
python scripts/check-document-scans.py
powershell -File scripts/check-local.ps1
npm.cmd run build
powershell -File scripts/check-local.ps1 -Production
~~~

## Current local QA candidate

Use the uncommitted 1.0.0 working tree based on develop 8fb2787. Apply additive migrations through 0030. Use Node 24, Edge and existing dependencies. A fresh checkout requires npm.cmd ci. Preserve the existing local key. On first setup only, run node scripts/local-session.mjs init.

~~~powershell
Set-Location D:\VeonIT\veonit-pulse
npm.cmd run db:migrate
npm.cmd run db:seed
$env:VITE_PULSE_PREVIEW = '1'
npm.cmd run dev -- --host 127.0.0.1 --port 5276 --strictPort
~~~

Use the role launchers in QA_HANDOFF.md from a second terminal. Keep a single listener. Stop an interactive development session with Ctrl+C.

## Step 5B launch

Use STEP_5B_QA.md for the current port 5173 and signed role launchers. The launcher opens /login and the verified server identity selects the functional dashboard. Existing /account deep links remain valid. Enter /employee/profile from the signed Employee window. The illustrative dashboard routes under /dev/preview are separate.
