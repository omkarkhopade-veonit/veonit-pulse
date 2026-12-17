# Leadership demonstration · 18 December 2026, 20:30 IST

Allow 40 minutes. Start fresh role windows at about 20:25 IST. Use only fictional data. The server listens on this computer alone. Use screen sharing for the walkthrough.

## Start in PowerShell

Use the configured checkout with Node, Edge and installed dependencies. If .dev.vars does not exist on a fresh development machine, run **node scripts/local-session.mjs init** once before starting. Never replace an existing key. When the server is already running skip this block.

~~~powershell
Set-Location D:\VeonIT\veonit-pulse
npm.cmd run demo:seed
npm.cmd run demo
~~~

The seed migrates local DB in .wrangler/pulse-demo and checks for its seed marker. It does not reset edits or restore the initial roster. Keep that terminal open. If the port is occupied check http://127.0.0.1:5280/api/v1/health and verify the expected names and counts. Do not stop an unidentified listener.

In separate PowerShell windows use **Set-Location D:\VeonIT\veonit-pulse** and run one line per window. The first two are sufficient for the presentation.

~~~powershell
node scripts/local-session.mjs admin http://127.0.0.1:5280 --demo
node scripts/local-session.mjs employee http://127.0.0.1:5280 --demo
node scripts/local-session.mjs alternate http://127.0.0.1:5280 --demo
node scripts/local-session.mjs leadership http://127.0.0.1:5280 --demo
~~~

Priya Shah opens http://127.0.0.1:5280/admin/dashboard. Aarav Deshmukh opens http://127.0.0.1:5280/employee/dashboard. Karan Mehta (alternate, internal RM) and Ananya Iyer (leadership) use the same Employee URL with Team approvals. The launcher places a signed cookie in a separate Edge context. Pasting a link into an ordinary browser can show sign-in. Keep each launcher running. The demo token expires after 60 minutes, compared with 10 minutes by default. Close an expired window and run its command again. Check for a saved record before retrying. Close Edge windows and press Ctrl+C in the server console after the meeting.

## Walkthrough

1. **0–6 minutes.** Show Priya's Active Workforce. On the baseline 12 people reconcile to 5 allocated, 2 unallocated, 4 internal and 1 management. Open Unallocated Employees, return via Dashboard and open a specialty bar. Explain that technology is independent of department. Expand Pending Mandatory Timesheets to show person, week and project. Switch to Aarav to explain personal leave, hours, tasks and reporting lines. Return to Priya.
2. **6–11 minutes.** Employees → Add Employee. Use Diya Kulkarni, VN-181230, diya.vn-181230@example.invalid, 555-0112, 1 Dec 2026, Software Engineering, Pune, QA Engineer, QA Automation, Karan Mehta and Standard. Choose a new number and email if rehearsed here before. Click Create employee once. Read the invitation pending message. No mail is sent.
3. **11–14 minutes.** Search employees by number, name and email independently. Refresh, search the number and click View. Confirm the manager. Cancel. The unassigned hire takes the total to 13 and unallocated to 3.
4. **14–17 minutes.** Edit → Quality Lead, Mumbai, 555-0134 → Save employee changes. Refresh and reopen the same number.
5. **17–23 minutes.** Allocations → select Diya, Sahyadri Logistics / Route Planner, Karan Mehta and 1 Dec 2026 → Assign project. Show the open row in Search assignment history. Demonstrate overlap rejection with Nila Retail / Store Insights and 4 Dec.
6. **23–27 minutes.** Dashboard → Allocated Employees now shows 6, total 13 and unallocated 2. Click View employees beside Route Planner. Return to Allocations, search by number, set Relief date to 5 Dec and click Relieve assignment. Assign Store Insights from 6 Dec. Show both rows.
7. **27–31 minutes.** Relieve Store Insights on 10 Dec. Employees → find Diya → Deactivate → Reason = End of fixed-term engagement → Confirm deactivation. Refresh and search under All statuses. View → Allocations and Activity. Return to Dashboard to show 12 active people.
8. **31–36 minutes.** Show data persisted independently of the browser. Run these read-only commands in a new project terminal. Point out the inactive row, both project intervals and the audit events.

~~~powershell
node scripts/inspect-pulse.mjs demo employees
node scripts/inspect-pulse.mjs demo allocations
node scripts/inspect-pulse.mjs demo audit
node scripts/inspect-pulse.mjs demo workforce
~~~

9. **36–40 minutes.** Explain that local identity, invitation capture and quarantine are demonstration facilities. Live identity, password policy, RM provisioning, Admin fallback and consolidated Leave Management need follow-up. Ask leadership to confirm reporting periods and approval authority. No full-duration rehearsal or production validation is implied.

Rehearse in the [isolated manual test environment](MANUAL_TESTING_GUIDE_5C.md) to keep the presentation roster unchanged. See the [metric definitions](DASHBOARD_METRIC_DICTIONARY.md) for date-dependent counts.
