import {recordQueue} from './record-queue.ts'
import {Router} from 'express'
export function overview(database:()=>D1Database){
 const router=Router()
 router.use('/history',recordQueue(database,`SELECT h.id,h.module,h.record_id,h.action,h.recorded_at queue_date,h.action||' '||h.module name
 FROM workflow_history h WHERE h.employee_id=?1 OR h.actor=?1`))
 router.get('/',async(_req,res)=>{
 const id=res.locals.person.id,db=database()
 const [tasks,leave,week,news,reviews,balances,allocation,holidays,announcements,orgManager,completed]=await db.batch([
 db.prepare("SELECT 'weekly-time' target,'Submit required timesheet for '||date('now','-6 days','weekday 1','-7 days') title,'Previous completed workweek' detail FROM outstanding_required_weeks WHERE employee_id=?1  UNION ALL SELECT 'weekly-time' target,'Correct timesheet for '||week title,feedback detail FROM timesheets WHERE employee_id=?1 AND state='returned' UNION ALL SELECT 'documents','Submit '||name,'Required document' FROM document_requirements_status WHERE employee_id=?1 AND status='missing' UNION ALL SELECT 'onboarding',title,coalesce(correction,'Outstanding onboarding requirement') FROM onboarding_items WHERE employee_id=?1 AND complete=0 AND submitted_at IS NULL UNION ALL SELECT 'documents','Replace '||c.name,d.note FROM employee_documents d JOIN document_categories c ON c.id=d.category WHERE owner=?1 AND status='correction' AND version=(SELECT max(version) FROM employee_documents x WHERE x.owner=d.owner AND x.category=d.category)").bind(id),
 db.prepare("SELECT count(*) AS count FROM leave_requests WHERE employee_id=? AND state='pending'").bind(id),
 db.prepare("SELECT week,state,target_minutes,(SELECT SUM(json_extract(value,'$.billable')+json_extract(value,'$.internal')) FROM json_each(lines)) AS minutes FROM timesheets WHERE employee_id=? ORDER BY week DESC LIMIT 1").bind(id),
 db.prepare("SELECT count(*) AS count FROM current_publications p WHERE state='published' AND (department_id IS NULL OR department_id=?) AND starts<=date('now') AND (expires IS NULL OR expires>=date('now')) AND NOT EXISTS(SELECT 1 FROM publication_receipts WHERE employee_id=? AND publication_id=p.id)").bind(res.locals.person.departmentId,id),
 db.prepare(`SELECT 'weekly-time' target,'Review timesheet for '||t.week title,e.name detail FROM timesheets t JOIN employees e ON e.id=t.employee_id WHERE t.manager_id=?1 AND t.employee_id<>?1 AND t.state='submitted' AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='rm')
 UNION ALL SELECT 'leave-requests','Review leave starting '||l.start,e.name FROM leave_requests l JOIN employees e ON e.id=l.employee_id WHERE l.state='pending' AND l.employee_id<>?1 AND ((l.manager_id=?1 AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='rm')) OR EXISTS(SELECT 1 FROM leadership_leave_scope s JOIN role_grants g ON g.employeeId=s.leader AND g.role='leadership' WHERE s.leader=?1 AND s.department=e.departmentId))`).bind(id),
 db.prepare(`SELECT (SELECT days FROM pto_grants WHERE employee_id=?1 AND year=strftime('%Y','now')) -
 coalesce((SELECT sum(days) FROM leave_requests WHERE employee_id=?1 AND kind='pto' AND state IN ('pending','approved') AND substr(start,1,4)=strftime('%Y','now')),0) available,
 coalesce((SELECT target_minutes FROM timesheets WHERE employee_id=?1 AND week=date('now','-6 days','weekday 1')),(SELECT target_minutes FROM weekly_targets WHERE effective_week<=date('now','-6 days','weekday 1') ORDER BY effective_week DESC LIMIT 1),(SELECT target_minutes FROM time_settings WHERE id=1)) target,
 (SELECT coalesce(sum(json_extract(line.value,'$.internal')+json_extract(line.value,'$.billable')),0)
 FROM timesheets t,json_each(t.lines) line WHERE t.employee_id=?1 AND t.week=date('now','-6 days','weekday 1')) minutes`).bind(id),
 db.prepare(`SELECT p.name project,c.name customer,m.name manager,a.start,a.end
 FROM assignments a JOIN projects p ON p.id=a.projectId JOIN customers c ON c.id=p.customerId JOIN employees m ON m.id=a.managerId
 WHERE a.employeeId=? AND date('now') BETWEEN a.start AND coalesce(a.end,'9999-12-31')`).bind(id),
 db.prepare(`SELECT h.day,h.name FROM effective_holidays h JOIN projects p ON p.customerId=h.customer_id JOIN assignments a ON a.projectId=p.id
 WHERE a.employeeId=? AND h.day BETWEEN a.start AND coalesce(a.end,'9999-12-31') AND h.day>=date('now') ORDER BY h.day LIMIT 5`).bind(id),
 db.prepare(`SELECT title,starts FROM current_publications WHERE kind='announcement' AND state='published' AND (department_id IS NULL OR department_id=?)
 AND starts<=date('now') AND (expires IS NULL OR expires>=date('now')) ORDER BY starts DESC,id DESC LIMIT 3`).bind(res.locals.person.departmentId),
 db.prepare('SELECT e.name FROM reporting_lines l JOIN employees e ON e.id=l.manager_id WHERE l.employee_id=?').bind(id),
 db.prepare(`SELECT event,createdAt FROM audit_events WHERE subject_id=? AND event IN
 ('onboarding.completed','document.verified','timesheet.approved','leave.approved','leave.rejected') ORDER BY id DESC LIMIT 20`).bind(id)])

 const personal={completed:completed.results,allocation:allocation.results[0]??null,holidays:holidays.results,announcements:announcements.results,manager:orgManager.results[0]??null,balances:balances.results[0],tasks:[...tasks.results,...reviews.results],pendingLeave:leave.results[0],latestWeek:week.results[0]??null,unread:news.results[0]}
 if(!res.locals.admin){res.json({personal});return}
 const [workforce,departments,queues]=await db.batch([
 db.prepare(`SELECT CASE WHEN e.management=1 THEN 'Management / Board' WHEN p.id IS NULL THEN 'Unassigned' WHEN c.internal=1 THEN 'Internal operations' ELSE 'Billable' END AS category,count(*) AS count FROM employees e
 LEFT JOIN assignments a ON a.employeeId=e.id AND date('now') BETWEEN a.start AND coalesce(a.end,'9999-12-31') LEFT JOIN projects p ON p.id=a.projectId LEFT JOIN customers c ON c.id=p.customerId WHERE e.active=1 GROUP BY category ORDER BY category`),
 db.prepare('SELECT d.name,count(e.id) AS count FROM departments d LEFT JOIN employees e ON e.departmentId=d.id AND e.active=1 GROUP BY d.id ORDER BY d.name'),
 db.prepare("SELECT (SELECT count(*) FROM leave_requests WHERE state='pending') AS pendingLeave,(SELECT count(*) FROM employees WHERE active=1 AND joined_on BETWEEN date('now','-29 days') AND date('now')) AS joiners,(SELECT count(*) FROM outstanding_required_weeks) AS overdue,(SELECT count(*) FROM onboarding_items WHERE complete=0) AS openChecklist,(SELECT count(*) FROM timesheets WHERE state='submitted') AS pendingTime,(SELECT count(*) FROM invitations WHERE state='queued') AS invitations")])
 res.json({personal,admin:{workforce:workforce.results,departments:departments.results,queues:queues.results[0]}})
 })
 return router
}
