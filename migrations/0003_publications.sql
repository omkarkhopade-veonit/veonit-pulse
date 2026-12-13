CREATE TABLE publications (
 id INTEGER PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('announcement','policy')), title TEXT NOT NULL, body TEXT NOT NULL,
 department_id INTEGER REFERENCES departments(id), starts TEXT NOT NULL, expires TEXT,
 state TEXT NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','published','archived')),
 revision INTEGER NOT NULL DEFAULT 1, author INTEGER NOT NULL REFERENCES employees(id), CHECK(expires IS NULL OR expires>=starts)
);
CREATE INDEX publications_audience ON publications(state,department_id,starts);
CREATE TABLE publication_receipts(publication_id INTEGER NOT NULL REFERENCES publications(id), employee_id INTEGER NOT NULL REFERENCES employees(id), read_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(publication_id,employee_id));
