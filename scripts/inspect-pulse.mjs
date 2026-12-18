import {DatabaseSync} from 'node:sqlite'
import {readdirSync} from 'node:fs'
const stores={demo:'pulse-demo',qa:'pulse-lifecycle',dev:'state'}
const [store='demo',table='workforce',number]=process.argv.slice(2)
const queries={
 notices:'SELECT e.number,n.module,n.created_at,n.read_at FROM notifications n JOIN employees e ON e.id=n.recipient ORDER BY n.id DESC',
 calendar:'SELECT c.name calendar,h.day,h.name,h.revision FROM effective_holidays h JOIN customers c ON c.id=h.customer_id ORDER BY h.day',
 revisions:'SELECT c.name calendar,v.day,v.previous_name,v.new_name,v.recorded_at FROM holiday_changes v JOIN customers c ON c.id=v.customer_id ORDER BY v.id DESC',
 decisions:'SELECT e.number,t.week,v.revision,v.state,v.created_at FROM timesheet_events v JOIN timesheets t ON t.id=v.sheet JOIN employees e ON e.id=t.employee_id ORDER BY v.id DESC',
 journal:'SELECT e.number,l.start,j.state,j.reserved_delta,j.used_delta FROM leave_journal j JOIN leave_requests l ON l.id=j.request_id JOIN employees e ON e.id=l.employee_id ORDER BY j.id',
 reviews:`SELECT e.number,c.name,d.version,d.status,r.outcome FROM employee_documents d JOIN employees e ON e.id=d.owner JOIN document_categories c ON c.id=d.category LEFT JOIN document_scan_jobs j ON j.document_id=d.id LEFT JOIN document_scan_results r ON r.job_id=j.job_id ORDER BY d.id DESC`,
 workforce:'SELECT allocation,count(*) employees FROM workforce_directory WHERE active GROUP BY allocation',
 employees:'SELECT number,name,designation,discipline,allocation,active,joined_on FROM workforce_directory ORDER BY id DESC',
 departments:'SELECT name,archived FROM departments',
 locations:'SELECT name,archived FROM locations',
 managers:"SELECT e.number,e.name FROM employees e JOIN role_grants r ON r.employeeId=e.id WHERE e.active AND r.role='rm'",
 customers:'SELECT name,internal,archived FROM customers',
 projects:'SELECT c.name customer,p.name project FROM projects p JOIN customers c ON c.id=p.customerId',
 allocations:'SELECT e.number,p.name project,m.name manager,a.start,a.end FROM assignments a JOIN employees e ON e.id=a.employeeId JOIN projects p ON p.id=a.projectId JOIN employees m ON m.id=a.managerId ORDER BY a.id DESC',
 leave:'SELECT e.number,l.kind,l.start,l.end,l.days,l.state FROM leave_requests l JOIN employees e ON e.id=l.employee_id',
 balances:"SELECT e.number,g.year,g.days entitlement,g.days-coalesce(sum(l.days),0) available FROM pto_grants g JOIN employees e ON e.id=g.employee_id LEFT JOIN leave_requests l ON l.employee_id=e.id AND l.kind='pto' AND l.state IN ('approved','pending') AND substr(l.start,1,4)=cast(g.year AS TEXT) GROUP BY e.id,g.year",
 timesheets:'SELECT e.number,t.week,t.state FROM timesheets t JOIN employees e ON e.id=t.employee_id',
 pending:'SELECT number,monday,customer,project FROM monthly_missing_weeks',
 onboarding:'SELECT e.number,i.complete,i.submitted_at,i.completed_at FROM onboarding_items i JOIN employees e ON e.id=i.employee_id',
 documents:'SELECT e.number,r.name,r.status FROM document_requirements_status r JOIN employees e ON e.id=r.employee_id',
 versions:'SELECT e.number,d.version,d.status,d.bytes FROM employee_documents d JOIN employees e ON e.id=d.owner',
 audit:'SELECT e.number,a.event,a.createdAt,a.request_id FROM audit_events a JOIN employees e ON e.id=a.subject_id ORDER BY a.id DESC'
}
if(!Object.hasOwn(stores,store)||!Object.hasOwn(queries,table))throw Error('Select demo, qa or dev and a documented query')
const root='.wrangler/'+stores[store]+'/v3/d1/miniflare-D1DatabaseObject/'
const files=readdirSync(root).filter(name=>/^[a-f0-9]{64}\.sqlite$/.test(name))
if(files.length!==1)throw Error('Expected a single local database')
const db=new DatabaseSync(root+files[0],{readOnly:true})
try{
 if(number&&!/^D5\d{8}$/.test(number))throw Error('Use the generated D5 employee number')
 if(number&&!['decisions','notices','employees','allocations','leave','balances','timesheets','pending','onboarding','documents','versions','reviews','journal','audit'].includes(table))throw Error('Choose a per-employee query')
 const stmt=db.prepare('SELECT * FROM ('+queries[table]+')'+(number?' WHERE number=?':'')+' LIMIT 100')
 console.table(number?stmt.all(number):stmt.all())
}finally{db.close()}
