# Leadership walkthrough · Monday 21 December 2026

Use local synthetic records. Avoid displaying private details or user-entered rows. Allow ten minutes. The presentation store already has a seed. Preserve it. Run these from D:\VeonIT\veonit-pulse in separate PowerShell windows. Skip the first command if health already responds.

~~~powershell
npm.cmd run demo
node scripts/local-session.mjs admin http://127.0.0.1:5280 --demo
node scripts/local-session.mjs employee http://127.0.0.1:5280 --demo
node scripts/local-session.mjs alternate http://127.0.0.1:5280 --demo
node scripts/local-session.mjs leadership http://127.0.0.1:5280 --demo
~~~

1. Check http://127.0.0.1:5280/api/v1/health and run **node scripts/inspect-pulse.mjs demo workforce**. At the 18 December check there were 13 active employees, 5 allocated, 3 unallocated, 4 internal and 1 management. Compare with the live counts. Required weeks can change after Friday.
2. In Admin show the active groups, specialty bars and missing-week breakdown. Drill into a staffed project. Show Customers → Current staffing, expand a project and show the manager. Open Add Employee and cancel without writing.
3. In Employee explain the four personal cards. Open Holidays and inspect the current month. Open My timesheet and use Previous week then Current week. Explain the project and target. Use the bell to show recent activity without changing read status.
4. In the alternate session open Team approvals. Contrast the RM roster with Leadership's scoped pending leave. Show Admin Reports and Settings. Refresh after changes in another session.
5. Use [QA evidence](ui-review/phase-1-step-5e/) for the write-heavy part. Show draft.png, time-review.png, 16-employee-timesheet.png, 14-rm-leave-approval.png, 15-updated-leave-balance.png and audit.png. For a live rehearsal use [5281](MANUAL_TESTING_GUIDE_5E.md).

Separate Edge windows carry local signed sessions. Relaunch after 60 minutes. An ordinary URL may show sign-in. Keep the presentation server and role launchers running. This is a local review, with external identity, email and production scanning pending.
