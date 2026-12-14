CREATE TABLE pto_adjustments (
 id INTEGER PRIMARY KEY,
 employee_id INTEGER NOT NULL,
 year INTEGER NOT NULL,
 previous_days INTEGER NOT NULL,
 days INTEGER NOT NULL CHECK(days BETWEEN 0 AND 366 AND days<>previous_days),
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 300),
 actor INTEGER NOT NULL REFERENCES employees(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(employee_id,year) REFERENCES pto_grants(employee_id,year)
);
CREATE TRIGGER apply_pto_adjustment AFTER INSERT ON pto_adjustments BEGIN
 UPDATE pto_grants SET days=NEW.days WHERE employee_id=NEW.employee_id AND year=NEW.year AND days=NEW.previous_days
 AND NEW.days>=coalesce((SELECT sum(days) FROM leave_requests WHERE employee_id=NEW.employee_id AND kind='pto'
 AND state IN ('approved','pending') AND substr(start,1,4)=CAST(NEW.year AS TEXT)),0);
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'grant changed or committed balance exceeds grant') END;
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.actor,'pto.adjusted',NEW.employee_id);
END;
CREATE TABLE timesheet_events (
 id INTEGER PRIMARY KEY, sheet INTEGER NOT NULL REFERENCES timesheets(id),
 revision INTEGER NOT NULL, state TEXT NOT NULL, actor INTEGER NOT NULL REFERENCES employees(id),
 feedback TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(sheet,revision)
);
CREATE TRIGGER timesheet_initial_event AFTER INSERT ON timesheets BEGIN
 INSERT INTO timesheet_events(sheet,revision,state,actor) VALUES(NEW.id,NEW.revision,NEW.state,NEW.employee_id);
END;
CREATE TRIGGER timesheet_transition_event AFTER UPDATE OF state ON timesheets WHEN OLD.state<>NEW.state BEGIN
 INSERT INTO timesheet_events(sheet,revision,state,actor,feedback) VALUES(NEW.id,NEW.revision,NEW.state,
 CASE WHEN NEW.state IN ('approved','returned') THEN NEW.manager_id ELSE NEW.employee_id END,
 CASE WHEN NEW.state IN ('approved','returned') THEN NEW.feedback END);
END;
