ALTER TABLE audit_events ADD COLUMN request_id TEXT;
ALTER TABLE audit_events ADD COLUMN resource_ref TEXT;
CREATE INDEX audit_request_correlation ON audit_events(request_id) WHERE request_id IS NOT NULL;
