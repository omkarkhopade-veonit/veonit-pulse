CREATE TABLE project_timesheet_policy (
 project_id INTEGER NOT NULL REFERENCES projects(id),effective_from TEXT NOT NULL,
 mandatory INTEGER NOT NULL CHECK(mandatory IN(0,1)),author INTEGER NOT NULL REFERENCES employees(id),
 PRIMARY KEY(project_id,effective_from)
);
