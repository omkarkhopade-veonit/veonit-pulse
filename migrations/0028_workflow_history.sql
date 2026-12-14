CREATE TABLE workflow_history (
 id INTEGER PRIMARY KEY,
 employee_id INTEGER NOT NULL REFERENCES employees(id),
 actor INTEGER REFERENCES employees(id),
 module TEXT NOT NULL CHECK(module IN ('onboarding','documents','leave-requests','weekly-time')),
 record_id INTEGER NOT NULL, action TEXT NOT NULL, recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX workflow_history_owner ON workflow_history(employee_id,recorded_at,id);
CREATE TRIGGER checklist_history_new AFTER INSERT ON onboarding_items BEGIN
 INSERT INTO workflow_history(employee_id,actor,module,record_id,action)
 VALUES(NEW.employee_id,NEW.created_by,'onboarding',NEW.id,'Checklist item assigned');
END;
CREATE TRIGGER checklist_history_submit AFTER UPDATE OF submitted_at ON onboarding_items
WHEN OLD.submitted_at IS NULL AND NEW.submitted_at IS NOT NULL BEGIN
 INSERT INTO workflow_history(employee_id,actor,module,record_id,action)
 VALUES(NEW.employee_id,NEW.employee_id,'onboarding',NEW.id,'Checklist item submitted');
END;
CREATE TRIGGER checklist_history_complete AFTER UPDATE OF complete ON onboarding_items WHEN OLD.complete=0 AND NEW.complete=1 BEGIN
 INSERT INTO workflow_history(employee_id,actor,module,record_id,action)
 VALUES(NEW.employee_id,NEW.completed_by,'onboarding',NEW.id,'Checklist item completed');
END;
CREATE TRIGGER required_document_history AFTER INSERT ON required_documents BEGIN
 INSERT INTO workflow_history(employee_id,actor,module,record_id,action)
 VALUES(NEW.employee_id,NEW.author,'documents',NEW.category,'Document requested');
END;
CREATE TRIGGER document_history_upload AFTER INSERT ON employee_documents BEGIN
 INSERT INTO workflow_history(employee_id,module,record_id,action) VALUES(NEW.owner,'documents',NEW.id,'Document quarantined');
END;
CREATE TRIGGER document_history_review AFTER UPDATE OF status ON employee_documents WHEN NEW.status IN ('verified','correction') BEGIN
 INSERT INTO workflow_history(employee_id,actor,module,record_id,action) VALUES(NEW.owner,NEW.reviewer,'documents',NEW.id,
 CASE NEW.status WHEN 'verified' THEN 'Document released' ELSE 'Document correction requested' END);
END;
CREATE TRIGGER time_history_event AFTER INSERT ON timesheet_events BEGIN
 INSERT INTO workflow_history(employee_id,actor,module,record_id,action)
 SELECT employee_id,NEW.actor,'weekly-time',NEW.sheet,'Timesheet '||NEW.state FROM timesheets WHERE id=NEW.sheet;
END;
CREATE TRIGGER leave_history_new AFTER INSERT ON leave_requests BEGIN
 INSERT INTO workflow_history(employee_id,actor,module,record_id,action) VALUES(NEW.employee_id,NEW.employee_id,'leave-requests',NEW.id,'Leave submitted');
END;
CREATE TRIGGER leave_history_decision AFTER UPDATE OF state ON leave_requests WHEN OLD.state<>NEW.state BEGIN
 INSERT INTO workflow_history(employee_id,actor,module,record_id,action) VALUES(NEW.employee_id,NEW.actor_id,'leave-requests',NEW.id,'Leave '||NEW.state);
END;
