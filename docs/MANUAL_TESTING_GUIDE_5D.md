# Pulse 5D · Rehearse one new hire in Edge

Use the configured Windows checkout, Node 24, Microsoft Edge and the existing ignored local fixture key. Only use fictional people and the generated sample PDF. Never copy .dev.vars into a terminal or message. This guide uses the December 2026 data and calendar. The navigation labels below are the ones shown in the sidebar.

## 1 · Prepare the isolated rehearsal

Use a separate PowerShell window for each server or open browser. Start **every** terminal in this folder.

~~~powershell
Set-Location D:\VeonIT\veonit-pulse
~~~

For testing, use port **5281** and store **qa**. The qa argument selects .wrangler/pulse-lifecycle on your machine and has no connection to the Git branch. Keep presentation work on 5280 separate. If 5281 is already serving the lifecycle environment, reuse it. Otherwise run in window 1

~~~powershell
$env:PULSE_LIFECYCLE='1'
try { npm.cmd run demo:seed } finally { Remove-Item Env:PULSE_LIFECYCLE }
node node_modules/vite/bin/vite.js --mode lifecycle --host 127.0.0.1 --port 5281 --strictPort
~~~

Wait for Vite to be ready. If Vite identifies another server in this mode, reuse it or stop your own previous test server with Ctrl+C. Never clear the database to release a lock. In window 2 run the first command below for Priya Shah. In window 3 run the second for Karan Mehta, Diya’s assigned internal manager for this scenario.

~~~powershell
node scripts/local-session.mjs admin http://127.0.0.1:5281 --demo
node scripts/local-session.mjs alternate http://127.0.0.1:5281 --demo
~~~

Admin opens http://127.0.0.1:5281/admin/dashboard. All employees including the RM open http://127.0.0.1:5281/employee/dashboard. Karan also has Team approvals. Each launcher starts an isolated Edge window. A copied URL alone cannot sign you in. Keep terminals open. After 60 minutes close and rerun the role command. Refresh each window after another person makes a change.

Window 4 is your inspection terminal. Generate one number and keep this window open. Record both printed values. Use them throughout.

~~~powershell
$n = 'D5' + (Get-Random -Minimum 10000000 -Maximum 100000000)
$email = 'diya.' + $n.ToLowerInvariant() + '@example.invalid'
$n
$email
node scripts/inspect-pulse.mjs qa employees $n
node scripts/inspect-pulse.mjs qa workforce
node scripts/inspect-pulse.mjs qa departments
node scripts/inspect-pulse.mjs qa locations
node scripts/inspect-pulse.mjs qa managers
node scripts/inspect-pulse.mjs qa projects
~~~

An empty employee result means the number is unused. If occupied, generate another pair. The baseline was 12 active people, with 5 allocated, 2 unallocated, 4 internal and 1 management. Write down your actual starting values.

## 2 · Priya creates and checks the record

1. Dashboard → Pending Mandatory Timesheets. Inspect week, employee, customer and project. Click again to collapse. The count represents missing required employee-weeks, not a lifetime total.
2. Employees → Add Employee. Enter **Diya** and **Kulkarni**, the printed Corporate email and Employee number, Contact phone **555-0112**, Joining date **1 December 2026**, Department **Software Engineering**, Location **Pune**, Designation **Software Engineer**, Technology or operations **Software Development**, Internal Reporting Manager **Karan Mehta · VN-104**, Workforce classification **Standard · allocate later**. Select from named options after they finish loading.
3. Click **Create employee** once. Expect “Employee created. Invitation pending.” This creates an invitation record only. Check the number in Search employees. If submission is uncertain, search before retrying. Duplicate number or email requires another unused pair.
4. Click **View**. Verify 1 Dec 2026, Karan and the phone. Switch among Employment, Allocations, Onboarding, Documents, Leave, Timesheets and Activity. A missing joining date shows Not recorded. **Close** exits without edits. **Edit Employee** opens the editor. Change Designation and click **Cancel**. Dismiss the discard prompt to keep editing. Set Designation to **Software Engineer II**, Contact phone to **555-0165** and click **Save Changes**. Expect “Employee updated”. Refresh, search the number and open View again. Changes to the organizational manager belong in Reporting managers to preserve history.
5. Return to Dashboard. The new Standard hire is unallocated. In Onboarding search **Find employee by name or number**. Creation already assigned **Review employee profile** through the database trigger. Do not assign it twice. To practice an additional approved checklist item use Checklist employee, Checklist requirement and **Assign requirement**. Every extra item must also be submitted and reviewed.
6. Private documents → Document owner → select Diya with the new number → Required category → **Education certificate** → **Request document**. Expect “Saved”. Onboarding should show one requested file. Dashboard → Pending Documents opens the recent-joiner subset. The count includes each active recent person once if any document is missing or returned. It excludes files awaiting HR. A joiner outside the rolling 30-day window can still have requirements.

~~~powershell
node scripts/inspect-pulse.mjs qa employees $n
node scripts/inspect-pulse.mjs qa onboarding $n
node scripts/inspect-pulse.mjs qa documents $n
node scripts/inspect-pulse.mjs qa audit $n
~~~

Expect active 1, Software Engineer II, the joining date, an incomplete checklist and a missing requirement. Phone and email are deliberately omitted from inspection output. Check them under View.

## 3 · Sign in as that exact Diya

In window 4 print this command, then **copy the printed line** to a new window 5 in the project directory and run it. This leaves window 4 available for scans and inspection.

~~~powershell
"node scripts/local-session.mjs $n http://127.0.0.1:5281 --demo"
~~~

Only the D5 plus eight digits format, matching synthetic email, exact Diya Kulkarni name, active non-management employee grant, no extra roles or document reviewer permission, supported development mode and marked demo store are eligible. A controlled fixture is signed locally. Using the employee command instead would open Aarav. Verify the number in **My profile**.

1. Diya's Dashboard → **Complete Later**. The dashboard remains available. Click **Resume onboarding** or refresh. **Continue** opens My profile while a checklist item is outstanding. Compare department, joining date, contact and manager. Use **Save contact details** only if correcting the phone. Under Onboarding checklist choose **Submit for checklist review**. Expect “Saved”, then Awaiting review. The server stores submitted_at.
2. Priya → Onboarding → refresh → Search onboarding checklist by the new number. Confirm the item belongs to Diya, then **Confirm completion**. Expect “Saved”. A missing button means the employee has yet to submit or a reviewer already acted. Diya still owes the file.
3. In window 4 create the exact synthetic one-page PDF once. Copy the full path printed. The file is under the Windows temporary directory.

~~~powershell
node scripts/demo-document.mjs qa $n create
~~~

4. Diya → Documents → **My Documents** → Required Documents → **Upload** beside Education certificate. Confirm Upload category, choose the printed file, verify the filename and click **Submit Document**. Expect “Document submitted. Security check in progress.” The upload task disappears from the dashboard. A blank, oversized or invalid file must fail. Use **Remove file** to change the selection. A second click during submission is disabled.
5. In window 4 run the commands below. This only records a simulated clean result for the latest matching synthetic file and bound scan job. It cannot approve HR verification.

~~~powershell
node scripts/inspect-pulse.mjs qa reviews $n
node scripts/demo-document.mjs qa $n scan
node scripts/inspect-pulse.mjs qa reviews $n
~~~

6. Priya → Private documents → refresh → Search document history by number. Version 1 should show **Pending HR Review**. Enter “Please provide the complete certificate” in Correction instructions and choose **Request correction**. Diya → Documents → refresh. Verify **Correction Required**, feedback and the returned task. Select **Resubmit**, choose the same generated sample again and **Submit Document**. This models a replacement version with safe predetermined bytes. Run the scan command once more for version 2.
7. Priya → refresh Private documents → search number → **Verify document** on version 2. Diya → refresh Documents → Verified. The prior version is Replaced in the UI. Dashboard now shows onboarding complete and no onboarding work. If the verification action is missing, check readback for pending_review, the latest version, owner separation and reviewer authority. Never edit scan tables by hand.

~~~powershell
node scripts/inspect-pulse.mjs qa reviews $n
node scripts/inspect-pulse.mjs qa versions $n
node scripts/inspect-pulse.mjs qa onboarding $n
~~~

Expected stored versions are correction and verified with two clean fixture outcomes. Completing the checklist sets complete to 1. A security result on its own does not complete onboarding.

## 4 · Project and calendar

Priya → Allocations → Assign employee = Diya with the same number → Destination project = **Sahyadri Logistics / Route Planner** → Internal reporting manager = **Karan Mehta** → Effective start = **1 December 2026** → **Assign project**. Expect “Changes saved”. Check Search assignment history. An overlapping assignment must be relieved first. Diya → My allocation → check Route Planner. Holidays → Christmas Day on 25 December. Do not relieve yet.

~~~powershell
node scripts/inspect-pulse.mjs qa allocations $n
node scripts/inspect-pulse.mjs qa workforce
~~~

## 5 · Leave and journal

1. Priya → Leave requests → Leave Management → Leave year **2026** → **Manage annual grants** → Grant employee = Diya → Annual paid leave days **2** → **Record annual grant**. Expect “Saved”. This is a small test entitlement. Use Search balances to find her row. Never grant twice. Existing entitlements require an authorized adjustment with a reason.
2. Diya → My leave → Leave year 2026 → **Apply for Leave**. Leave category Paid time off, Leave start 2 Dec, Leave end 4 Dec, Leave reason Family event. Confirm three working days and **Submit request**. Expect insufficient balance and no request. **Cancel**. If the estimate fails, verify the year, allocation, calendar, working day and active manager.
3. Repeat with both dates **2 December 2026**. Expect “Leave request submitted”, one reserved day and one available. Try the same dates again. An overlap must fail. Priya can see the organization request, but Admin status alone cannot decide it.
4. Karan → Team approvals → refresh → Search leave approvals by number → **Approve leave** → Leave decision note “Approved as planned” → **Confirm decision**. Expect “Decision saved”. Reload Diya’s My leave. One day taken, zero reserved, one available. A repeated decision must fail.
5. Diya → submit a separate request for **3 December 2026**. Karan → refresh Team approvals → search the same number → **Reject leave** → enter “Please reschedule” → **Confirm decision**. A rejection needs a reason. Diya → refresh. Approved and Rejected rows remain. Available stays at one day. An outstanding request can be withdrawn before decision. Retain decided requests for history.

~~~powershell
node scripts/inspect-pulse.mjs qa leave $n
node scripts/inspect-pulse.mjs qa balances $n
node scripts/inspect-pulse.mjs qa journal $n
~~~

Journal deltas in order are (+1,0), (−1,+1), (+1,0), (−1,0) for reserved and used days. Net reserved 0, used 1.

## 6 · Weekly time and reports

1. Diya → My timesheet → Week starting (Monday) **7 December 2026**. Wait for the target to load. Enter **480** billable minutes on each day from 7 through 11 December. Leave internal and weekend minutes at zero. Click **Submit week**. Expect submitted, 2,400 minutes. If rejected, check project dates and a single assigned manager for the week.
2. Karan → Team approvals → refresh → Timesheet approvals → find Diya for 7 December → **Approve**. Diya → refresh, reselect the week and check **approved**. Inputs are locked and Submit week is gone. Leadership alone cannot approve time.
3. Priya → Reports → **Operational reports** → Operational report = Leave requests → employee = Diya with the same number → **Apply filters**. Expect two records totaling two requested days across both statuses. Only the approved day consumes entitlement. **Recent audit events** → Search audit history by employee number. Confirm the approval and rejection.

~~~powershell
node scripts/inspect-pulse.mjs qa timesheets $n
node scripts/inspect-pulse.mjs qa audit $n
~~~

## 7 · Safe cleanup and persistence

Priya → Allocations → Search assignment history by number → Relief date **15 December 2026** → **Relieve assignment**. Then Employees → search number → **Deactivate** → Reason “End of fixed-term engagement” → **Confirm deactivation**. Expect “Employee deactivated”. If blocked, resolve current or future assignments and direct reports. Do not deactivate another record. Refresh Diya’s session. Protected requests are rejected. In Admin search under All statuses → View → Documents, Allocations, Leave, Timesheets and Activity. History stays intact. Dashboard totals should return to your starting values.

~~~powershell
node scripts/inspect-pulse.mjs qa employees $n
node scripts/inspect-pulse.mjs qa workforce
node scripts/inspect-pulse.mjs qa audit $n
~~~

To verify disk persistence, stop only your own server with Ctrl+C, restart using the same mode and port without reseeding, then reopen Admin and repeat the searches. Active status 0 and the retained rows must survive. Do not reset data. For another rehearsal generate a fresh number.

## Automated alternative

With the lifecycle server running, use **node scripts/check-5d.mjs** in the project folder. This creates its own Diya, checks signed UI actions and database state and refreshes the evidence PNGs. Do not run it during a manual rehearsal. Completed reference run **D516352125** is inactive. Use that number for readback only. If interrupted, inspect the last completed action before continuing. For the presentation environment see [the meeting handbook](LEADERSHIP_DEMO_5D.md).
