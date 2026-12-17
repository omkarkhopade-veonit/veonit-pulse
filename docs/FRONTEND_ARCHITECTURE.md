# Frontend architecture

App mounts ThemeProvider and the client-side BrowserRouter. The @/ alias resolves to src in Vite and frontend TypeScript. The Worker uses its existing configuration. Tailwind's Vite plugin runs alongside React and Cloudflare.

| Location | Responsibility |
| --- | --- |
| app/providers | Theme context, OS preference listener, storage fallback |
| app/routes/app-router.tsx | Entry, nested workspace routes, planned pages and not-found handling |
| components/layout | Shared shell, sidebar navigation, header, theme selector and mobile Sheet |
| components/common | Page headers, panels, metrics, definition lists, quick links, empty and loading/error feedback |
| components/ui and lib/utils.ts | Official shadcn Radix Nova Card, Button and Sheet sources and class utility |
| config/navigation.ts | Typed workspace groups, labels, icons, paths and scoped permission metadata |
| features/admin/pages and features/employee/pages | Read-only dashboard previews |
| features/dev/status.tsx | Cancellable same-origin health request with response validation and retry |
| mocks/dashboard-data.ts | Illustrative allocation, department, activity and employee scenarios |

The root and /login show the employee sign-in entry. /dev/preview enables fixture selection only in explicitly opted-in loopback development. Workspace routes fail closed in production. Both /admin/dashboard and /employee/dashboard use the same shell. The admin prefix also supports employees, onboarding, customers, projects, allocations, reporting-managers, leaves, timesheets, holidays, announcements, reports and settings. The employee prefix supports profile, documents, allocation, leaves, timesheets, holidays, announcements, team-approvals and settings. These module routes show planned pages. The ordinary employee sidebar hides team approvals. Both workspaces have planned policies routes. Local /dev/status reads the real API. Unmatched addresses display the frontend not-found page.

Workspace comes from the URL. Drawer, sidebar and employee scenario state stay in memory. Only the color preference uses localStorage. Navigation metadata describes future scope. Preview links and direct routes confer no permissions. Every protected future operation requires Worker-side identity, active-account, role, record and field checks. RMs approve assigned timesheets, and assigned RMs or authorized Leadership may approve leave. Admin monitoring confers no approval rights. Customers have no workspace, account or approval flow.

Introduce feature API clients when real endpoints exist. Keep URLs relative and propagate abort signals, validate response bodies and expose recoverable errors. Do not put real HR information into fixture modules.

Employee pending tasks derive from fixture domain statuses in features/employee/tasks.ts. Counts and rows consume the same list. Dashboard workforce groups and percentages share one summary in mocks/dashboard-data.ts. The shared health schema drives src/lib/api-client.ts.

## Step 5B authenticated navigation

FunctionalWorkspace protects /admin/:slug and /employee/:slug using the same-origin session, employee and grants endpoints. The shared AppShell contains live feature components. Authenticated sign-in selects the server-determined dashboard. The legacy /account page still hosts the combined workflow surface for existing integrations. Presentation dashboards are isolated under /dev/preview/admin and /dev/preview/employee. See STEP_5B_QA.md for current routes and role scopes.
