INSERT INTO departments(id,name) VALUES(1,'Sample Engineering') ON CONFLICT(id) DO NOTHING;
INSERT INTO locations(id,name) VALUES(1,'Sample Office') ON CONFLICT(id) DO NOTHING;
INSERT INTO employees(id,number,email,name,departmentId,locationId) VALUES(1,'DEMO-001','admin@example.invalid','Sample Administrator',1,1),(2,'DEMO-002','employee@example.invalid','Sample Employee',1,1) ON CONFLICT(id) DO NOTHING;
INSERT INTO role_grants(employeeId,role) VALUES(1,'admin'),(1,'rm'),(2,'employee') ON CONFLICT DO NOTHING;
INSERT INTO customers(id,name,internal) VALUES(1,'VeonIT',1),(2,'Sample Customer',0) ON CONFLICT(id) DO NOTHING;
INSERT INTO projects(id,customerId,name) VALUES(1,1,'Sample Internal Project') ON CONFLICT(id) DO NOTHING;
INSERT INTO assignments(id,employeeId,projectId,managerId,start) VALUES(1,2,1,1,'2026-12-01') ON CONFLICT(id) DO NOTHING;
