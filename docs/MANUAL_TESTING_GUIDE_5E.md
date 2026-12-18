# Local QA · December 2026

Use PowerShell, Node 24, Edge and the existing local fixture key. Run each window from D:\VeonIT\veonit-pulse. Use only 5281 for the lifecycle. Reuse a healthy 5281 or run the following in a separate terminal.

~~~powershell
$env:PULSE_LIFECYCLE='1'
try { npm.cmd run demo:seed } finally { Remove-Item Env:PULSE_LIFECYCLE }
node node_modules/vite/bin/vite.js --mode lifecycle --host 127.0.0.1 --port 5281 --strictPort
~~~

Run each role in its own terminal. Keep the original Admin terminal open.

~~~powershell
node scripts/local-session.mjs admin http://127.0.0.1:5281 --demo
node scripts/local-session.mjs alternate http://127.0.0.1:5281 --demo
node scripts/local-session.mjs leadership http://127.0.0.1:5281 --demo
~~~

Use the [detailed new-hire walkthrough](MANUAL_TESTING_GUIDE_5D.md) for the form values, identity, checklist and scans. Use the [48 cases](QA_TEST_CASES_5E.csv) for expected outcomes. Use a fresh number for each hire and the same number for all its steps.

~~~powershell
$n='D5'+(Get-Random -Minimum 10000000 -Maximum 100000000)
$email='diya.'+$n.ToLowerInvariant()+'@example.invalid'
$n
$email
~~~

1. Create Diya Kulkarni, Software Engineer, Software Engineering, Pune, Software Development, 1 Dec 2026, 555-0112, manager Karan Mehta. Verify edits after reload. Confirm assigned checklist and request Education certificate. Launch the new employee in a separate terminal using the printed number in place of $n.
~~~powershell
node scripts/local-session.mjs $n http://127.0.0.1:5281 --demo
node scripts/demo-document.mjs qa $n create
node scripts/demo-document.mjs qa $n scan
~~~
2. Create the file first. Run scan only after each upload. Check correction and replacement, then verify. Complete the profile review. Confirm the dashboard no longer lists completed actions.
3. Create the named customer and project in cases 15–16. Use the seeded Sahyadri Logistics / Route Planner for the hire so the 2026 calendar exists. Try overlap before relief. Use a separate hire for the reassignment rehearsal. In Holidays test the new customer's calendar Monday–Friday, add a future synthetic holiday, rename it and archive it. Review history.
4. Grant two paid days under Leave requests. Run overflow case 24 first. Then approve 2 Dec and reject 3 Dec in Karan's window. Reload Employee. Confirm one day available.
5. Open My timesheet for Monday 7 Dec. Use minutes. Save five entries of 480, refresh and select that Monday again. Submit. Karan returns with feedback. Add a Monday activity and resubmit. Approve and check the lock. Do not switch managers midweek.
6. Publish an announcement and text policy effective 1 Dec. Confirm employee access and download. Read one notification then all updates. Refresh. Check Reports and export before relief. End assignment on 15 Dec and deactivate with a reason. Confirm inactive history and denial. Use the [database guide](DATABASE_AND_WORKFLOW_GUIDE.md) for inspection.
7. For automation in a separate shell run the first two lines below. Record the printed QA number, wait for PASS, stop only your QA server with Ctrl+C, restart it with the same lifecycle command, then run the last two lines. The verification creates calendar records only for that QA customer. This scenario depends on December 2026 dates and a future 29 December.

~~~powershell
$env:PULSE_5E='1'
node scripts/check-5d.mjs
$n=Read-Host 'Printed QA number'
node scripts/check-5d.mjs $n --verify
~~~

Run suites sequentially on this database. Keep failed records for investigation. Use the matching signed fixtures only. Never copy a token or private object into Jira.
