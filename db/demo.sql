INSERT INTO departments(id,name) VALUES(1,'Software Engineering'),(2,'Human Resources'),(3,'Operations'),(4,'Administration');
INSERT INTO locations(id,name) VALUES(1,'Pune'),(2,'Hyderabad'),(3,'Mumbai'),(4,'Bengaluru'),(5,'Remote');
INSERT INTO employees(id,number,name,email,departmentId,locationId,designation,joined_on,specialty,management) VALUES
(1,'VN-101','Priya Shah','admin@example.invalid',2,1,'People Operations Lead','2023-06-12','Human Resources',0),
(2,'VN-102','Aarav Deshmukh','employee@example.invalid',1,1,'Software Engineer',date('now','-20 days'),'Software Development',0),
(3,'VN-103','Ananya Iyer','leadership@example.invalid',3,4,'Director','2022-01-10','Internal Operations',1),
(4,'VN-104','Karan Mehta','alternate@example.invalid',1,3,'Engineering Manager','2022-08-01','Software Development',0),
(5,'VN-105','Sneha Joshi','sneha@example.invalid',1,2,'Quality Engineer','2025-03-04','QA Automation',0),
(6,'VN-106','Rahul Jadhav','rahul@example.invalid',1,1,'Platform Engineer','2024-05-22','DevOps',0),
(7,'VN-107','Riya Kulkarni','riya@example.invalid',1,5,'Data Engineer',date('now','-8 days'),'Data Engineering',0),
(8,'VN-108','Aditya Patil','aditya@example.invalid',1,3,'CRM Consultant','2024-03-04','Salesforce',0),
(9,'VN-109','Nisha Rao','nisha@example.invalid',4,1,'Office Coordinator','2024-03-04','Administration',0),
(10,'VN-110','Nikhil Menon','nikhil@example.invalid',1,4,'Test Analyst','2024-03-04','Manual Testing',0),
(11,'VN-111','Tanvi Nair','tanvi@example.invalid',1,2,'Data Analyst','2025-09-12','Data Engineering',0),
(12,'VN-112','Akash Bhat','akash@example.invalid',1,3,'Backend Engineer','2025-09-12','Software Development',0);
INSERT INTO role_grants SELECT id,'employee' FROM employees;
INSERT INTO role_grants VALUES(1,'admin'),(1,'rm'),(3,'leadership'),(4,'rm');
INSERT INTO leadership_leave_scope VALUES(3,1);
INSERT INTO document_reviewers VALUES(1);
INSERT INTO reporting_lines(employee_id,manager_id) SELECT id,CASE WHEN id IN (4,9) THEN 1 ELSE 4 END FROM employees WHERE id NOT IN (1,3);
INSERT INTO customers(id,name,internal) VALUES(1,'VeonIT',1),(2,'Sahyadri Logistics',0),(3,'Nila Retail',0),(4,'Indus Renewables',0);
INSERT INTO projects(id,name,customerId) VALUES(1,'People Operations',1),(2,'Route Planner',2),(3,'Store Insights',3),(4,'Solar Analytics',4),(5,'Platform Engineering',1);
INSERT INTO assignments(employeeId,projectId,managerId,start)
SELECT id,CASE WHEN id IN (1,9) THEN 1 WHEN id IN (2,4) THEN 5 WHEN id IN (5,6) THEN 2 WHEN id IN (8,10) THEN 3 ELSE 4 END,
 CASE WHEN id IN (4,9) THEN 1 ELSE 4 END,joined_on FROM employees WHERE id NOT IN (3,7,12);
INSERT INTO calendars(customer_id,year,working_days) SELECT id,strftime('%Y','now'),'[1,2,3,4,5]' FROM customers;
INSERT INTO holidays(customer_id,day,name,year) SELECT id,'2026-12-25','Christmas Day',2026 FROM customers;
INSERT INTO pto_grants SELECT id,2026,18 FROM employees;
INSERT INTO document_categories(id,name) VALUES(1,'Education certificate'),(2,'Experience letter');
INSERT INTO required_documents VALUES(2,1,1),(7,2,1);
INSERT INTO onboarding_items(employee_id,title,created_by) VALUES(2,'Confirm emergency contact',1),(5,'Complete orientation',1);
UPDATE onboarding_items SET complete=1,completed_by=1 WHERE employee_id=5;
INSERT INTO leave_requests(employee_id,manager_id,kind,start,end,days,work_dates,reason) VALUES
(2,4,'pto','2026-12-08','2026-12-08',1,'["2026-12-08"]','Personal leave'),
(5,4,'pto','2026-12-09','2026-12-09',1,'["2026-12-09"]','Personal leave'),
(2,4,'pto','2026-12-22','2026-12-22',1,'["2026-12-22"]','Family event');
UPDATE leave_requests SET state='approved',actor_id=4 WHERE start='2026-12-08';
UPDATE leave_requests SET state='rejected',actor_id=4,decision_note='Please propose another date' WHERE start='2026-12-09';
INSERT INTO publications(kind,title,body,starts,author) VALUES('announcement','December engineering forum','Join the platform team on Friday at 3 pm.','2026-12-01',1),('policy','Remote working policy','Confirm your work location with your reporting manager.','2026-12-01',1);
UPDATE publications SET state='published',revision=revision+1;
