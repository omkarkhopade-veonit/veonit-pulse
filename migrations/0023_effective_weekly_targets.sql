CREATE TABLE weekly_targets (
 effective_week TEXT PRIMARY KEY NOT NULL CHECK(strftime('%w',effective_week)='1'),
 target_minutes INTEGER NOT NULL CHECK(target_minutes BETWEEN 1 AND 10080),
 actor INTEGER NOT NULL REFERENCES employees(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER weekly_target_audit AFTER INSERT ON weekly_targets BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.actor,'time.target_configured',NEW.actor);
END;
