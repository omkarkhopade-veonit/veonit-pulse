ALTER TABLE departments ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN(0,1));
ALTER TABLE locations ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN(0,1));
CREATE TRIGGER employee_active_organization_insert BEFORE INSERT ON employees
WHEN NEW.active=1 AND (EXISTS(SELECT 1 FROM departments WHERE id=NEW.departmentId AND archived=1)
 OR EXISTS(SELECT 1 FROM locations WHERE id=NEW.locationId AND archived=1))
BEGIN SELECT RAISE(ABORT,'organization unavailable'); END;
CREATE TRIGGER employee_active_organization_update BEFORE UPDATE OF active,departmentId,locationId ON employees
WHEN NEW.active=1 AND (EXISTS(SELECT 1 FROM departments WHERE id=NEW.departmentId AND archived=1)
 OR EXISTS(SELECT 1 FROM locations WHERE id=NEW.locationId AND archived=1))
BEGIN SELECT RAISE(ABORT,'organization unavailable'); END;
-- Migration 0015 now records both correction and release in audit_document_review.
DROP TRIGGER doc_review_audit;
CREATE TRIGGER checklist_completion_audit AFTER UPDATE OF complete ON onboarding_items
WHEN OLD.complete=0 AND NEW.complete=1 BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.completed_by,'onboarding.completed',NEW.employee_id);
END;
