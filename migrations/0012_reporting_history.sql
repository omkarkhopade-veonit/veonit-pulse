ALTER TABLE reporting_lines ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
CREATE TABLE reporting_history (
 id INTEGER PRIMARY KEY,employee_id INTEGER NOT NULL REFERENCES employees(id), manager_id INTEGER NOT NULL REFERENCES employees(id),
 effective_from TEXT, effective_to TEXT, revision INTEGER NOT NULL, UNIQUE(employee_id,revision)
);
INSERT INTO reporting_history(employee_id,manager_id,revision) SELECT employee_id,manager_id,revision FROM reporting_lines;
CREATE TRIGGER reporting_history_new AFTER INSERT ON reporting_lines BEGIN
 INSERT INTO reporting_history(employee_id,manager_id,effective_from,revision) VALUES(NEW.employee_id,NEW.manager_id,strftime('%Y-%m-%dT%H:%M:%fZ','now'),NEW.revision);
END;
CREATE TRIGGER reporting_manager_change BEFORE UPDATE ON reporting_lines WHEN
 NEW.employee_id<>OLD.employee_id OR NEW.revision<>OLD.revision+1 OR NEW.manager_id=OLD.manager_id OR
 EXISTS(WITH RECURSIVE chain(id) AS(SELECT NEW.manager_id UNION SELECT r.manager_id FROM reporting_lines r JOIN chain c ON r.employee_id=c.id) SELECT 1 FROM chain WHERE id=NEW.employee_id)
 BEGIN SELECT RAISE(ABORT,'invalid reporting change'); END;
CREATE TRIGGER reporting_history_change AFTER UPDATE ON reporting_lines BEGIN
 UPDATE reporting_history SET effective_to=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE employee_id=NEW.employee_id AND revision=OLD.revision;
 INSERT INTO reporting_history(employee_id,manager_id,effective_from,revision) VALUES(NEW.employee_id,NEW.manager_id,strftime('%Y-%m-%dT%H:%M:%fZ','now'),NEW.revision);
END;
