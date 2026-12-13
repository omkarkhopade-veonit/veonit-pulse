ALTER TABLE invitations ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
CREATE TABLE local_invitation_messages (
 id INTEGER PRIMARY KEY, employee_id INTEGER NOT NULL REFERENCES employees(id),
 revision INTEGER NOT NULL, login_url TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(employee_id, revision)
);
CREATE TRIGGER onboarding_task_audit AFTER INSERT ON onboarding_items BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.created_by,'onboarding.assigned',NEW.employee_id);
END;
CREATE TRIGGER onboarding_review_audit AFTER UPDATE OF complete ON onboarding_items WHEN NEW.complete=1 AND OLD.complete=0 BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.completed_by,'onboarding.verified',NEW.employee_id);
END;
CREATE TRIGGER default_profile_checklist AFTER INSERT ON audit_events WHEN NEW.event='employee.created' BEGIN
 INSERT INTO onboarding_items(employee_id,title,created_by) VALUES(NEW.subject_id,'Review employee profile',NEW.actor_id);
END;
