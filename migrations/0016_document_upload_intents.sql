CREATE TABLE document_uploads (
 owner INTEGER NOT NULL REFERENCES employees(id),
 request_key TEXT NOT NULL,
 category INTEGER NOT NULL REFERENCES document_categories(id),
 object_key TEXT NOT NULL UNIQUE,
 sha256 TEXT NOT NULL CHECK(length(sha256)=64),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 1048576),
 base_version INTEGER NOT NULL CHECK(base_version>=0),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 finalized INTEGER NOT NULL DEFAULT 0 CHECK(finalized IN (0,1)),
 PRIMARY KEY(owner,request_key)
);
CREATE INDEX document_upload_pending ON document_uploads(created_at) WHERE finalized=0;
CREATE TRIGGER finish_document_upload AFTER UPDATE OF finalized ON document_uploads
WHEN OLD.finalized=0 AND NEW.finalized=1 BEGIN
 SELECT CASE WHEN NEW.base_version != (SELECT coalesce(max(version),0) FROM employee_documents WHERE owner=NEW.owner AND category=NEW.category)
 THEN RAISE(ABORT,'Upload version conflict') END;
 INSERT INTO employee_documents(owner,category,version,object_key,bytes)
 VALUES(NEW.owner,NEW.category,NEW.base_version+1,NEW.object_key,NEW.bytes);
 INSERT INTO document_scan_jobs(job_id,document_id,version,object_key,sha256)
 SELECT lower(hex(randomblob(16))),id,version,object_key,NEW.sha256 FROM employee_documents WHERE object_key=NEW.object_key;
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.owner,'document.quarantined',NEW.owner);
END;
