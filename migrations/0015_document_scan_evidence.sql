CREATE TABLE document_scan_jobs (
 job_id TEXT PRIMARY KEY NOT NULL,
 document_id INTEGER NOT NULL UNIQUE REFERENCES employee_documents(id),
 version INTEGER NOT NULL,
 object_key TEXT NOT NULL UNIQUE,
 sha256 TEXT NOT NULL CHECK(length(sha256)=64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
 queued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Only a trusted scanner adapter with private database access may insert a result.
-- No employee-facing route accepts results or creates scanner credentials.
CREATE TABLE document_scan_results (
 job_id TEXT PRIMARY KEY NOT NULL REFERENCES document_scan_jobs(job_id),
 version INTEGER NOT NULL,
 object_key TEXT NOT NULL,
 sha256 TEXT NOT NULL,
 scanner TEXT NOT NULL CHECK(length(trim(scanner)) BETWEEN 1 AND 120),
 scanned_at TEXT NOT NULL,
 outcome TEXT NOT NULL CHECK(outcome IN ('clean','failed','threat'))
);
CREATE TRIGGER validate_scan_result BEFORE INSERT ON document_scan_results
WHEN NOT EXISTS (
 SELECT 1 FROM document_scan_jobs j JOIN employee_documents d ON d.id=j.document_id
 WHERE j.job_id=NEW.job_id AND j.version=NEW.version AND d.version=j.version
 AND j.object_key=NEW.object_key AND d.object_key=j.object_key AND j.sha256=NEW.sha256
 AND julianday(NEW.scanned_at) BETWEEN julianday(j.queued_at) AND julianday('now')
 AND d.status='quarantined' AND NOT EXISTS (
 SELECT 1 FROM employee_documents newer WHERE newer.owner=d.owner AND newer.category=d.category AND newer.version>d.version)
) BEGIN SELECT RAISE(ABORT,'Scan evidence does not match current upload'); END;
CREATE TRIGGER apply_clean_scan AFTER INSERT ON document_scan_results WHEN NEW.outcome='clean' BEGIN
 UPDATE employee_documents SET status='pending_review' WHERE id=(SELECT document_id FROM document_scan_jobs WHERE job_id=NEW.job_id);
END;
CREATE TRIGGER audit_document_review AFTER UPDATE OF status ON employee_documents
WHEN NEW.status IN ('correction','verified') BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.reviewer,'document.'||NEW.status,NEW.owner);
END;
CREATE VIEW releasable_documents AS
 SELECT d.*,j.sha256 FROM employee_documents d JOIN document_scan_jobs j ON j.document_id=d.id
 JOIN document_scan_results r ON r.job_id=j.job_id AND r.outcome='clean'
 WHERE d.object_key=j.object_key AND d.version=j.version AND NOT EXISTS
 (SELECT 1 FROM employee_documents newer WHERE newer.owner=d.owner AND newer.category=d.category AND newer.version>d.version);
