CREATE TABLE holiday_changes (
 id INTEGER PRIMARY KEY,customer_id INTEGER NOT NULL,day TEXT NOT NULL,
 previous_name TEXT NOT NULL, new_name TEXT, actor INTEGER NOT NULL REFERENCES employees(id),
 recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(customer_id,day) REFERENCES holidays(customer_id,day)
);
CREATE INDEX holiday_change_lookup ON holiday_changes(customer_id,day,id);
CREATE VIEW effective_holidays AS
 SELECT h.customer_id,h.day,h.year,coalesce(v.new_name,h.name) name,coalesce(v.id,0) revision
 FROM holidays h LEFT JOIN holiday_changes v ON v.id=(SELECT max(id) FROM holiday_changes WHERE customer_id=h.customer_id AND day=h.day)
 WHERE v.id IS NULL OR v.new_name IS NOT NULL;
CREATE TRIGGER holiday_changed AFTER INSERT ON holiday_changes BEGIN
 INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata)
 VALUES(NEW.actor,CASE WHEN NEW.new_name IS NULL THEN 'holiday.archived' ELSE 'holiday.renamed' END,NEW.actor,'holiday/'||NEW.customer_id||'/'||NEW.day,json_object('revision',NEW.id));
END;
CREATE TRIGGER notification_document_verified AFTER UPDATE OF status ON employee_documents
 WHEN NEW.status='verified' AND OLD.status<>'verified' BEGIN
 INSERT INTO notifications(recipient,message,module,resource_id) VALUES(NEW.owner,'HR verified your document.','documents',NEW.id);
END;
CREATE INDEX notification_unread ON notifications(recipient,read_at,id);
CREATE INDEX assignment_project_dates ON assignments(projectId,start,end);
CREATE INDEX time_review_state ON timesheets(manager_id,state,week);
CREATE INDEX leave_review_state ON leave_requests(manager_id,state,start);
