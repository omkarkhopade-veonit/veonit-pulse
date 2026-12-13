CREATE TABLE onboarding_templates(
 id INTEGER PRIMARY KEY,title TEXT NOT NULL UNIQUE,active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),
 author INTEGER NOT NULL REFERENCES employees(id)
);
CREATE TRIGGER onboarding_apply_templates AFTER INSERT ON audit_events WHEN NEW.event='employee.created' BEGIN
 INSERT INTO onboarding_items(employee_id,title,created_by)
 SELECT NEW.subject_id,title,NEW.actor_id FROM onboarding_templates WHERE active=1;
END;
