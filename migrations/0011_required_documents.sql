CREATE TABLE required_documents(
 employee_id INTEGER NOT NULL REFERENCES employees(id),category INTEGER NOT NULL REFERENCES document_categories(id),
 author INTEGER NOT NULL REFERENCES employees(id),PRIMARY KEY(employee_id,category)
);
CREATE TRIGGER notify_required_document AFTER INSERT ON required_documents BEGIN
 INSERT INTO notifications(recipient,message) VALUES(NEW.employee_id,'A document has been requested.');
 INSERT INTO audit_events(actor_id,event,subject_id) VALUES(NEW.author,'document.requested',NEW.employee_id);
END;
CREATE VIEW document_requirements_status AS
 SELECT r.employee_id,r.category,c.name,coalesce((SELECT status FROM employee_documents d WHERE d.owner=r.employee_id AND d.category=r.category ORDER BY d.version DESC LIMIT 1),'missing') status
 FROM required_documents r JOIN document_categories c ON c.id=r.category;
