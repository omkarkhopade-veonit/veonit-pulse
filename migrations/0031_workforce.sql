ALTER TABLE employees ADD COLUMN specialty TEXT CHECK(length(specialty) BETWEEN 1 AND 100);
ALTER TABLE employees ADD COLUMN inactive_reason TEXT;
CREATE VIEW workforce_directory AS
 SELECT e.*,coalesce(e.specialty,'Unclassified') discipline,
 CASE WHEN e.management=1 THEN 'management' WHEN a.id IS NULL THEN 'unallocated'
      WHEN c.internal=1 THEN 'internal' ELSE 'allocated' END allocation,
 p.id current_project,p.name project,c.name customer,m.name manager,
 e.joined_on BETWEEN date('now','-29 days') AND date('now') recent,
 EXISTS(SELECT 1 FROM document_requirements_status r WHERE r.employee_id=e.id AND r.status IN ('missing','correction')) missing
 FROM employees e LEFT JOIN assignments a ON a.employeeId=e.id AND date('now') BETWEEN a.start AND coalesce(a.end,'9999-12-31')
 LEFT JOIN projects p ON p.id=a.projectId LEFT JOIN customers c ON c.id=p.customerId
 LEFT JOIN employees m ON m.id=a.managerId;

CREATE VIEW monthly_missing_weeks AS
 WITH RECURSIVE weeks(monday) AS (
 SELECT date('now','start of month','weekday 1')
 UNION ALL SELECT date(monday,'+7 days') FROM weeks WHERE date(monday,'+7 days')<=date('now'))
 SELECT DISTINCT e.id,e.number,e.name,w.monday,p.name project,c.name customer
 FROM weeks w JOIN assignments a ON a.start<=date(w.monday,'+4 days') AND coalesce(a.end,'9999-12-31')>=w.monday
 JOIN employees e ON e.id=a.employeeId AND e.active=1
 JOIN projects p ON p.id=a.projectId JOIN customers c ON c.id=p.customerId
 WHERE date(w.monday,'+4 days')<date('now')
 AND (c.internal=1 OR 1=(SELECT mandatory FROM project_timesheet_policy rule WHERE rule.project_id=p.id
 AND rule.effective_from<=min(coalesce(a.end,'9999-12-31'),date(w.monday,'+4 days')) ORDER BY rule.effective_from DESC LIMIT 1))
 AND NOT EXISTS(SELECT 1 FROM timesheets t WHERE t.employee_id=e.id AND t.week=w.monday AND t.state IN ('submitted','approved','returned'));
