CREATE TABLE leadership_leave_scope (
 leader INTEGER NOT NULL REFERENCES employees(id), department INTEGER NOT NULL REFERENCES departments(id), PRIMARY KEY(leader,department)
);
CREATE TABLE leave_journal (
 id INTEGER PRIMARY KEY, request_id INTEGER NOT NULL REFERENCES leave_requests(id),
 state TEXT NOT NULL, reserved_delta INTEGER NOT NULL, used_delta INTEGER NOT NULL,
 UNIQUE(request_id,state)
);
INSERT INTO leave_journal(request_id,state,reserved_delta,used_delta)
 SELECT id,'pending',days,0 FROM leave_requests WHERE kind='pto';
INSERT INTO leave_journal(request_id,state,reserved_delta,used_delta)
 SELECT id,state,-days,CASE WHEN state='approved' THEN days ELSE 0 END FROM leave_requests WHERE kind='pto' AND state<>'pending';
CREATE TRIGGER journal_reserve AFTER INSERT ON leave_requests WHEN NEW.kind='pto' BEGIN
 INSERT INTO leave_journal(request_id,state,reserved_delta,used_delta) VALUES(NEW.id,'pending',NEW.days,0);
END;
CREATE TRIGGER journal_decide AFTER UPDATE OF state ON leave_requests WHEN NEW.kind='pto' AND OLD.state='pending' AND NEW.state<>'pending' BEGIN
 INSERT INTO leave_journal(request_id,state,reserved_delta,used_delta) VALUES(NEW.id,NEW.state,-NEW.days,CASE WHEN NEW.state='approved' THEN NEW.days ELSE 0 END);
END;
CREATE TRIGGER leave_decision_audit AFTER UPDATE OF state ON leave_requests BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.actor_id,'leave.'||NEW.state,NEW.employee_id);
END;
