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
