CREATE TRIGGER allocation_insert BEFORE INSERT ON assignments
WHEN EXISTS(SELECT 1 FROM assignments a WHERE a.employeeId=NEW.employeeId AND a.start<=coalesce(NEW.end,'9999-12-31') AND coalesce(a.end,'9999-12-31')>=NEW.start)
 OR NOT EXISTS(SELECT 1 FROM employees m JOIN role_grants g ON g.employeeId=m.id WHERE m.id=NEW.managerId AND m.active=1 AND g.role='rm')
 OR NOT EXISTS(SELECT 1 FROM employees e JOIN projects p ON p.id=NEW.projectId JOIN customers c ON c.id=p.customerId WHERE e.id=NEW.employeeId AND e.active=1 AND (e.management=0 OR c.internal=1))
BEGIN SELECT RAISE(ABORT,'allocation denied'); END;
CREATE TRIGGER allocation_history BEFORE UPDATE ON assignments
WHEN OLD.end IS NOT NULL OR NEW.end IS NULL OR NEW.start<>OLD.start OR NEW.employeeId<>OLD.employeeId OR NEW.projectId<>OLD.projectId OR NEW.managerId<>OLD.managerId OR NEW.id<>OLD.id
BEGIN SELECT RAISE(ABORT,'allocation denied'); END;
