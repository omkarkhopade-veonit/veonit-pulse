CREATE TABLE audit_request_context(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1),
 actor INTEGER NOT NULL REFERENCES employees(id),
 request_id TEXT NOT NULL, resource_ref TEXT
);
