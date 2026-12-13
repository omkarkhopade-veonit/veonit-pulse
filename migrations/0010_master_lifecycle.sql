ALTER TABLE customers ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));
ALTER TABLE projects ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));
CREATE TRIGGER allocation_active_project BEFORE INSERT ON assignments
 WHEN EXISTS(SELECT 1 FROM projects p JOIN customers c ON c.id=p.customerId WHERE p.id=NEW.projectId AND (p.archived=1 OR c.archived=1))
 BEGIN SELECT RAISE(ABORT,'allocation denied'); END;
CREATE TRIGGER time_review_audit AFTER UPDATE OF state ON timesheets WHEN NEW.state IN ('approved','returned') BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.manager_id,'timesheet.'||NEW.state,NEW.employee_id);
END;
CREATE TRIGGER doc_review_audit AFTER UPDATE OF status ON employee_documents WHEN NEW.status='correction' BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.reviewer,'document.correction',NEW.owner);
END;
