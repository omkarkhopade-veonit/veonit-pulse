INSERT INTO departments(id,name) VALUES(1,'Sample Engineering') ON CONFLICT(id) DO NOTHING;
INSERT INTO locations(id,name) VALUES(1,'Sample Office') ON CONFLICT(id) DO NOTHING;
INSERT INTO employees(id,number,email,name,departmentId,locationId) VALUES(1,'DEMO-001','admin@example.invalid','Sample Administrator',1,1),(2,'DEMO-002','employee@example.invalid','Sample Employee',1,1) ON CONFLICT(id) DO NOTHING;
INSERT INTO role_grants(employeeId,role) VALUES(1,'admin'),(1,'rm'),(2,'employee') ON CONFLICT DO NOTHING;
INSERT INTO customers(id,name,internal) VALUES(1,'VeonIT',1),(2,'Sample Customer',0) ON CONFLICT(id) DO NOTHING;
INSERT INTO projects(id,customerId,name) VALUES(1,1,'Sample Internal Project') ON CONFLICT(id) DO NOTHING;
INSERT INTO assignments(id,employeeId,projectId,managerId,start) SELECT 1,2,1,1,'2026-12-01' WHERE NOT EXISTS(SELECT 1 FROM assignments WHERE id=1);

-- Illustrative local schedule and grants only; no production policy is implied.
INSERT INTO calendars(customer_id,year,working_days) VALUES(1,2026,'[1,2,3,4,5]'),(1,2027,'[1,2,3,4,5]'),(2,2027,'[1,2,3,4,5]') ON CONFLICT DO NOTHING;
INSERT INTO pto_grants VALUES(2,2026,8),(2,2027,8) ON CONFLICT DO NOTHING;

INSERT INTO document_categories(id,name) VALUES(1,'Synthetic sample') ON CONFLICT DO NOTHING;
INSERT INTO document_reviewers(employee_id) VALUES(1) ON CONFLICT DO NOTHING;

-- Local-only leadership fixture, limited to the synthetic engineering department.
INSERT INTO employees(number,name,email,departmentId,locationId,management) VALUES('DEMO-LEAD','Sample Leadership','leadership@example.invalid',1,1,1) ON CONFLICT(number) DO NOTHING;
INSERT INTO role_grants(employeeId,role) SELECT id,'leadership' FROM employees WHERE email='leadership@example.invalid' ON CONFLICT DO NOTHING;
INSERT INTO leadership_leave_scope(leader,department) SELECT id,1 FROM employees WHERE email='leadership@example.invalid' ON CONFLICT DO NOTHING;

INSERT INTO employees(number,name,email,departmentId,locationId) VALUES('DEMO-RM','Sample Alternate Manager','alternate@example.invalid',1,1) ON CONFLICT(number) DO NOTHING;
INSERT INTO role_grants(employeeId,role) SELECT id,'rm' FROM employees WHERE email='alternate@example.invalid' ON CONFLICT DO NOTHING;

-- No Leadership department scope is granted to this negative-control fixture.
INSERT INTO role_grants(employeeId,role) SELECT id,'leadership' FROM employees WHERE email='alternate@example.invalid' ON CONFLICT DO NOTHING;
