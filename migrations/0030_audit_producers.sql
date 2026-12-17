ALTER TABLE audit_events ADD COLUMN metadata TEXT CHECK(metadata IS NULL OR json_valid(metadata));
CREATE INDEX audit_resource_history ON audit_events(resource_ref,id);
CREATE TRIGGER correlate_audit_event AFTER INSERT ON audit_events
WHEN EXISTS(SELECT 1 FROM audit_request_context) BEGIN
 UPDATE audit_events SET request_id=coalesce(NEW.request_id,(SELECT request_id FROM audit_request_context)),
 resource_ref=coalesce(NEW.resource_ref,(SELECT resource_ref FROM audit_request_context)),
 metadata=coalesce(NEW.metadata,json_object('operation',NEW.event))
 WHERE id=NEW.id;
END;
DROP TRIGGER leave_decision_audit;
CREATE TRIGGER leave_decision_audit AFTER UPDATE OF state ON leave_requests BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(NEW.actor_id,'leave.'||NEW.state,NEW.employee_id,'leave/'||NEW.id,json_object('state',NEW.state,'days',NEW.days));
END;
DROP TRIGGER onboarding_task_audit;
CREATE TRIGGER onboarding_task_audit AFTER INSERT ON onboarding_items BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(NEW.created_by,'onboarding.assigned',NEW.employee_id,'onboarding/'||NEW.id,json_object('complete',NEW.complete));
END;
DROP TRIGGER onboarding_review_audit;
CREATE TRIGGER onboarding_review_audit AFTER UPDATE OF complete ON onboarding_items WHEN NEW.complete=1 AND OLD.complete=0 BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(NEW.completed_by,'onboarding.verified',NEW.employee_id,'onboarding/'||NEW.id,json_object('complete',NEW.complete));
END;
DROP TRIGGER checklist_completion_audit;
CREATE TRIGGER checklist_completion_audit AFTER UPDATE OF complete ON onboarding_items
WHEN OLD.complete=0 AND NEW.complete=1 BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(NEW.completed_by,'onboarding.completed',NEW.employee_id,'onboarding/'||NEW.id,json_object('complete',NEW.complete));
END;
DROP TRIGGER time_review_audit;
CREATE TRIGGER time_review_audit AFTER UPDATE OF state ON timesheets WHEN NEW.state IN ('approved','returned') BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(NEW.manager_id,'timesheet.'||NEW.state,NEW.employee_id,'timesheet/'||NEW.id,json_object('state',NEW.state,'revision',NEW.revision));
END;
DROP TRIGGER audit_document_review;
CREATE TRIGGER audit_document_review AFTER UPDATE OF status ON employee_documents
WHEN NEW.status IN ('correction','verified') BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(NEW.reviewer,'document.'||NEW.status,NEW.owner,'document/'||NEW.id,json_object('version',NEW.version,'status',NEW.status));
END;
DROP TRIGGER notify_required_document;
CREATE TRIGGER notify_required_document AFTER INSERT ON required_documents BEGIN
 INSERT INTO notifications(recipient,message,module,resource_id) VALUES(NEW.employee_id,'A document has been requested.','documents',NEW.category);
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(NEW.author,'document.requested',NEW.employee_id,'requirement/'||NEW.employee_id||'/'||NEW.category,json_object('category',NEW.category));
END;
DROP TRIGGER finish_document_upload;
CREATE TRIGGER finish_document_upload AFTER UPDATE OF finalized ON document_uploads
WHEN OLD.finalized=0 AND NEW.finalized=1 BEGIN
 SELECT CASE WHEN NEW.base_version != (SELECT coalesce(max(version),0) FROM employee_documents WHERE owner=NEW.owner AND category=NEW.category)
 THEN RAISE(ABORT,'Upload version conflict') END;
 INSERT INTO employee_documents(owner,category,version,object_key,bytes)
 VALUES(NEW.owner,NEW.category,NEW.base_version+1,NEW.object_key,NEW.bytes);
 INSERT INTO document_scan_jobs(job_id,document_id,version,object_key,sha256)
 SELECT lower(hex(randomblob(16))),id,version,object_key,NEW.sha256 FROM employee_documents WHERE object_key=NEW.object_key;
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(coalesce((SELECT actor FROM audit_request_context),NEW.owner),'document.quarantined',NEW.owner,'document/'||(SELECT id FROM employee_documents WHERE object_key=NEW.object_key),json_object('version',NEW.base_version+1,'replacesVersion',NEW.base_version));
END;
DROP TRIGGER apply_pto_adjustment;
CREATE TRIGGER apply_pto_adjustment AFTER INSERT ON pto_adjustments BEGIN
 UPDATE pto_grants SET days=NEW.days WHERE employee_id=NEW.employee_id AND year=NEW.year AND days=NEW.previous_days
 AND NEW.days>=coalesce((SELECT sum(days) FROM leave_requests WHERE employee_id=NEW.employee_id AND kind='pto'
 AND state IN ('approved','pending') AND substr(start,1,4)=CAST(NEW.year AS TEXT)),0);
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'grant changed or committed balance exceeds grant') END;
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(NEW.actor,'pto.adjusted',NEW.employee_id,'adjustment/'||NEW.id,json_object('year',NEW.year,'previousDays',NEW.previous_days,'days',NEW.days));
END;
DROP TRIGGER weekly_target_audit;
CREATE TRIGGER weekly_target_audit AFTER INSERT ON weekly_targets BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) VALUES(NEW.actor,'time.target_configured',NEW.actor,'weekly-target/'||NEW.effective_week,json_object('minutes',NEW.target_minutes));
END;
CREATE TRIGGER audit_departments_insert AFTER INSERT ON departments BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'department.created',actor,'departments/'||NEW.id,json_object('archived',NEW.archived) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_locations_insert AFTER INSERT ON locations BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'location.created',actor,'locations/'||NEW.id,json_object('archived',NEW.archived) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_customers_insert AFTER INSERT ON customers BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'customer.created',actor,'customers/'||NEW.id,json_object('internal',NEW.internal) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_projects_insert AFTER INSERT ON projects BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'project.created',actor,'projects/'||NEW.id,json_object('customer',NEW.customerId) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_publications_insert AFTER INSERT ON publications BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,NEW.kind||'.created',actor,'publication/'||NEW.id,json_object('edition',NEW.edition,'previous',NEW.previous_id) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_publications_update AFTER UPDATE ON publications BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,NEW.kind||'.'||NEW.state,actor,'publication/'||NEW.id,json_object('state',NEW.state,'revision',NEW.revision,'supersedes',NEW.previous_id) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_leave_requests_insert AFTER INSERT ON leave_requests BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'leave.applied',NEW.employee_id,'leave/'||NEW.id,json_object('kind',NEW.kind,'days',NEW.days) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_timesheet_events_insert AFTER INSERT ON timesheet_events BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'timesheet.'||NEW.state,(SELECT employee_id FROM timesheets WHERE id=NEW.sheet),'timesheet/'||NEW.sheet,json_object('revision',NEW.revision) FROM audit_request_context WHERE singleton=1 AND NEW.state NOT IN ('approved','returned');
END;
CREATE TRIGGER audit_calendars_insert AFTER INSERT ON calendars BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'calendar.created',actor,'calendar/'||NEW.customer_id||'/'||NEW.year,json_object('revision',NEW.revision) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_holidays_insert AFTER INSERT ON holidays BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'holiday.published',actor,'holiday/'||NEW.customer_id||'/'||NEW.day,json_object('year',NEW.year) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_document_categories_insert AFTER INSERT ON document_categories BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'document.category_created',actor,'document-category/'||NEW.id,json_object('id',NEW.id) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_onboarding_templates_insert AFTER INSERT ON onboarding_templates BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'onboarding.template_created',actor,'template/'||NEW.id,json_object('active',NEW.active) FROM audit_request_context WHERE singleton=1;
END;
CREATE TRIGGER audit_onboarding_templates_update AFTER UPDATE ON onboarding_templates BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 SELECT actor,'onboarding.template_updated',actor,'template/'||NEW.id,json_object('active',NEW.active) FROM audit_request_context WHERE singleton=1;
END;
CREATE TABLE system_audit_events(
 id INTEGER PRIMARY KEY,actor_id INTEGER REFERENCES employees(id),source TEXT NOT NULL,event TEXT NOT NULL,
 subject_id INTEGER REFERENCES employees(id),resource_ref TEXT NOT NULL,request_id TEXT,
 metadata TEXT NOT NULL CHECK(json_valid(metadata)),createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TRIGGER audit_scan_result AFTER INSERT ON document_scan_results BEGIN
 INSERT INTO system_audit_events(source,event,subject_id,resource_ref,metadata)
 SELECT 'scanner','document.scan_result',d.owner,'document/'||d.id,
 json_object('job',j.job_id,'version',j.version,'outcome',NEW.outcome,'scannedAt',NEW.scanned_at)
 FROM document_scan_jobs j JOIN employee_documents d ON d.id=j.document_id WHERE j.job_id=NEW.job_id;
END;
CREATE TRIGGER audit_role_grants_assigned AFTER INSERT ON role_grants BEGIN
 INSERT INTO system_audit_events(actor_id,source,event,subject_id,resource_ref,request_id,metadata)
 VALUES((SELECT actor FROM audit_request_context),'database','grant.assigned',NEW.employeeId,'employee/'||NEW.employeeId,
 (SELECT request_id FROM audit_request_context),json_object('permission',NEW.role,'department',NULL));
END;
CREATE TRIGGER audit_role_grants_revoked AFTER DELETE ON role_grants BEGIN
 INSERT INTO system_audit_events(actor_id,source,event,subject_id,resource_ref,request_id,metadata)
 VALUES((SELECT actor FROM audit_request_context),'database','grant.revoked',OLD.employeeId,'employee/'||OLD.employeeId,
 (SELECT request_id FROM audit_request_context),json_object('permission',OLD.role,'department',NULL));
END;
CREATE TRIGGER audit_document_reviewers_assigned AFTER INSERT ON document_reviewers BEGIN
 INSERT INTO system_audit_events(actor_id,source,event,subject_id,resource_ref,request_id,metadata)
 VALUES((SELECT actor FROM audit_request_context),'database','grant.assigned',NEW.employee_id,'employee/'||NEW.employee_id,
 (SELECT request_id FROM audit_request_context),json_object('permission','document-review','department',NULL));
END;
CREATE TRIGGER audit_document_reviewers_revoked AFTER DELETE ON document_reviewers BEGIN
 INSERT INTO system_audit_events(actor_id,source,event,subject_id,resource_ref,request_id,metadata)
 VALUES((SELECT actor FROM audit_request_context),'database','grant.revoked',OLD.employee_id,'employee/'||OLD.employee_id,
 (SELECT request_id FROM audit_request_context),json_object('permission','document-review','department',NULL));
END;
CREATE TRIGGER audit_leadership_leave_scope_assigned AFTER INSERT ON leadership_leave_scope BEGIN
 INSERT INTO system_audit_events(actor_id,source,event,subject_id,resource_ref,request_id,metadata)
 VALUES((SELECT actor FROM audit_request_context),'database','grant.assigned',NEW.leader,'employee/'||NEW.leader,
 (SELECT request_id FROM audit_request_context),json_object('permission','leadership-leave','department',NEW.department));
END;
CREATE TRIGGER audit_leadership_leave_scope_revoked AFTER DELETE ON leadership_leave_scope BEGIN
 INSERT INTO system_audit_events(actor_id,source,event,subject_id,resource_ref,request_id,metadata)
 VALUES((SELECT actor FROM audit_request_context),'database','grant.revoked',OLD.leader,'employee/'||OLD.leader,
 (SELECT request_id FROM audit_request_context),json_object('permission','leadership-leave','department',OLD.department));
END;
