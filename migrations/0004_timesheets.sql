CREATE TABLE timesheets(
 id INTEGER PRIMARY KEY,employee_id INTEGER NOT NULL REFERENCES employees(id),week TEXT NOT NULL,lines TEXT NOT NULL CHECK(json_valid(lines)),
 state TEXT NOT NULL CHECK(state IN ('draft','submitted','returned','approved')),revision INTEGER NOT NULL DEFAULT 1,
 manager_id INTEGER REFERENCES employees(id),feedback TEXT,decided_at TEXT,target_minutes INTEGER NOT NULL DEFAULT 2400,
 UNIQUE(employee_id,week)
);
CREATE INDEX timesheet_review ON timesheets(manager_id,state);
CREATE TABLE time_settings(id INTEGER PRIMARY KEY CHECK(id=1),target_minutes INTEGER NOT NULL CHECK(target_minutes BETWEEN 1 AND 10080));
INSERT INTO time_settings VALUES(1,2400);
