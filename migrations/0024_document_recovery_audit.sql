CREATE TABLE document_recoveries (
 document_id INTEGER PRIMARY KEY REFERENCES employee_documents(id),
 recovered_by INTEGER NOT NULL REFERENCES employees(id),
 recovered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
