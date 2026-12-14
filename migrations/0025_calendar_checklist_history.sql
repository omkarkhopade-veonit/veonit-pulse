ALTER TABLE calendars ADD COLUMN revised_by INTEGER REFERENCES employees(id);
CREATE TABLE calendar_history (
 customer_id INTEGER NOT NULL, year INTEGER NOT NULL, revision INTEGER NOT NULL,
 working_days TEXT NOT NULL, actor INTEGER REFERENCES employees(id), recorded_at TEXT,
 PRIMARY KEY(customer_id,year,revision), FOREIGN KEY(customer_id,year) REFERENCES calendars(customer_id,year)
);
-- Preserve the observed baseline without inventing historical authors or dates.
INSERT INTO calendar_history(customer_id,year,revision,working_days) SELECT customer_id,year,revision,working_days FROM calendars;
CREATE TRIGGER calendar_created AFTER INSERT ON calendars BEGIN
 INSERT INTO calendar_history VALUES(NEW.customer_id,NEW.year,NEW.revision,NEW.working_days,NEW.revised_by,CURRENT_TIMESTAMP);
END;
CREATE TRIGGER calendar_revised AFTER UPDATE OF revision ON calendars BEGIN
 INSERT INTO calendar_history VALUES(NEW.customer_id,NEW.year,NEW.revision,NEW.working_days,NEW.revised_by,CURRENT_TIMESTAMP);
END;
ALTER TABLE onboarding_items ADD COLUMN submitted_at TEXT;
ALTER TABLE onboarding_items ADD COLUMN correction TEXT;
ALTER TABLE onboarding_items ADD COLUMN completed_at TEXT;
CREATE TRIGGER checklist_completion_time AFTER UPDATE OF complete ON onboarding_items WHEN NEW.complete=1 AND OLD.complete=0 BEGIN
 UPDATE onboarding_items SET completed_at=CURRENT_TIMESTAMP WHERE id=NEW.id;
END;
