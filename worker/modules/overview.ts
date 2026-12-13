import {Router} from 'express'
export function overview(database:()=>D1Database){
 const router=Router()
 router.get('/',async(_req,res)=>{
 const id=res.locals.person.id,db=database()
 const [tasks,leave,week,news,reviews,balances]=await db.batch([
 db.prepare("SELECT 'weekly-time' target,'Submit required timesheet for '||date('now','-6 days','weekday 1','-7 days') title,'Previous completed workweek' detail WHERE EXISTS(  SELECT 1 FROM assignments a JOIN projects p ON p.id=a.projectId JOIN customers c ON c.id=p.customerId WHERE a.employeeId=?1 AND (c.internal=1 OR 1=(SELECT mandatory FROM project_timesheet_policy rule WHERE rule.project_id=p.id AND rule.effective_from<=min(coalesce(a.end,'9999-12-31'),date('now','-6 days','weekday 1','-3 days')) ORDER BY rule.effective_from DESC LIMIT 1)) AND a.start<=date('now','-6 days','weekday 1','-3 days') AND coalesce(a.end,'9999-12-31')>=date('now','-6 days','weekday 1','-7 days'))  AND NOT EXISTS(SELECT 1 FROM timesheets t WHERE t.employee_id=?1 AND t.week=date('now','-6 days','weekday 1','-7 days') AND t.state IN ('submitted','approved','returned'))  UNION ALL SELECT 'weekly-time' target,'Correct timesheet for '||week title,feedback detail FROM timesheets WHERE employee_id=?1 AND state='returned' UNION ALL SELECT 'documents','Submit '||name,'Required document' FROM document_requirements_status WHERE employee_id=?1 AND status='missing' UNION ALL SELECT 'onboarding',title,'Outstanding onboarding requirement' FROM onboarding_items WHERE employee_id=?1 AND complete=0 UNION ALL SELECT 'documents','Replace '||c.name,d.note FROM employee_documents d JOIN document_categories c ON c.id=d.category WHERE owner=?1 AND status='correction' AND version=(SELECT max(version) FROM employee_documents x WHERE x.owner=d.owner AND x.category=d.category)").bind(id),
 db.prepare("SELECT count(*) AS count FROM leave_requests WHERE employee_id=? AND state='pending'").bind(id),
 db.prepare("SELECT week,state,target_minutes,(SELECT SUM(json_extract(value,'$.billable')+json_extract(value,'$.internal')) FROM json_each(lines)) AS minutes FROM timesheets WHERE employee_id=? ORDER BY week DESC LIMIT 1").bind(id),
 db.prepare("SELECT count(*) AS count FROM publications p WHERE state='published' AND (department_id IS NULL OR department_id=?) AND starts<=date('now') AND (expires IS NULL OR expires>=date('now')) AND NOT EXISTS(SELECT 1 FROM publication_receipts WHERE employee_id=? AND publication_id=p.id)").bind(res.locals.person.departmentId,id),
 db.prepare(`SELECT 'weekly-time' target,'Review timesheet for '||t.week title,e.name detail FROM timesheets t JOIN employees e ON e.id=t.employee_id WHERE t.manager_id=?1 AND t.employee_id<>?1 AND t.state='submitted' AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='rm')
 UNION ALL SELECT 'leave-requests','Review leave starting '||l.start,e.name FROM leave_requests l JOIN employees e ON e.id=l.employee_id WHERE l.state='pending' AND l.employee_id<>?1 AND ((l.manager_id=?1 AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='rm')) OR EXISTS(SELECT 1 FROM leadership_leave_scope s JOIN role_grants g ON g.employeeId=s.leader AND g.role='leadership' WHERE s.leader=?1 AND s.department=e.departmentId))`).bind(id),
 db.prepare(`SELECT (SELECT days FROM pto_grants WHERE employee_id=?1 AND year=strftime('%Y','now')) -
 coalesce((SELECT sum(days) FROM leave_requests WHERE employee_id=?1 AND kind='pto' AND state IN ('pending','approved') AND substr(start,1,4)=strftime('%Y','now')),0) available,
 (SELECT coalesce(sum(json_extract(line.value,'$.internal')+json_extract(line.value,'$.billable')),0)
 FROM timesheets t,json_each(t.lines) line WHERE t.employee_id=?1 AND t.week=date('now','-6 days','weekday 1')) minutes`).bind(id)])
 const personal={balances:balances.results[0],tasks:[...tasks.results,...reviews.results],pendingLeave:leave.results[0],latestWeek:week.results[0]??null,unread:news.results[0]}
 if(!res.locals.admin){res.json({personal});return}
 const [workforce,departments,queues]=await db.batch([
 db.prepare(`SELECT CASE WHEN e.management=1 THEN 'Management / Board' WHEN p.id IS NULL THEN 'Unassigned' WHEN c.internal=1 THEN 'Internal operations' ELSE 'Billable' END AS category,count(*) AS count FROM employees e
 LEFT JOIN assignments a ON a.employeeId=e.id AND date('now') BETWEEN a.start AND coalesce(a.end,'9999-12-31') LEFT JOIN projects p ON p.id=a.projectId LEFT JOIN customers c ON c.id=p.customerId WHERE e.active=1 GROUP BY category ORDER BY category`),
 db.prepare('SELECT d.name,count(e.id) AS count FROM departments d LEFT JOIN employees e ON e.departmentId=d.id AND e.active=1 GROUP BY d.id ORDER BY d.name'),
 db.prepare("SELECT (SELECT count(*) FROM leave_requests WHERE state='pending') AS pendingLeave,(SELECT count(*) FROM timesheets WHERE state='submitted') AS pendingTime,(SELECT count(*) FROM invitations WHERE state='queued') AS invitations")])
 res.json({personal,admin:{workforce:workforce.results,departments:departments.results,queues:queues.results[0]}})
 })
 return router
}
