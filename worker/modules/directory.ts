import {auditedBatch} from './audited-write.ts'
import {Router} from 'express'
import {z} from 'zod'
import { AppError } from '../middleware/errors.ts'
const phone=z.string().trim().regex(/^[+0-9() -]{5,30}$/)
const specialty=z.string().trim().min(1).max(100).nullable()
const employeeInput=z.strictObject({phone:phone.optional(),specialty:specialty.optional(),joined:z.iso.date().optional(),designation:z.string().trim().max(100).default(''),number:z.string().trim().min(1).max(32),name:z.string().trim().min(1).max(100),email:z.email().max(255).transform(s=>s.toLowerCase()),departmentId:z.number().int().positive(),locationId:z.number().int().positive(),management:z.boolean().default(false),managerId:z.number().int().positive()})
export function directory(database:()=>D1Database){
 const router=Router()
 router.get('/choices',async(_req,res)=>{
   const [department,location,manager,employee,customer,project]=await database().batch([
     'SELECT id,name FROM departments WHERE archived=0 ORDER BY name',
     'SELECT id,name FROM locations WHERE archived=0 ORDER BY name',
     "SELECT e.id,e.name,e.number FROM employees e JOIN role_grants g ON g.employeeId=e.id AND g.role='rm' WHERE e.active=1 ORDER BY e.name",
     'SELECT id,name,number,active FROM employees ORDER BY name',
     'SELECT id,name FROM customers WHERE archived=0 ORDER BY name',
     "SELECT p.id,c.name||' / '||p.name name FROM projects p JOIN customers c ON c.id=p.customerId WHERE p.archived=0 AND c.archived=0 ORDER BY c.name,p.name"
   ].map(sql=>database().prepare(sql)))
   res.json({department:department.results,location:location.results,manager:manager.results,employee:employee.results,customer:customer.results,project:project.results})
 })
 router.get('/summary',async(_req,res)=>{
   const [groups,distribution,projects,counts,missing]=await database().batch([
    'SELECT allocation,count(*) n FROM workforce_directory WHERE active GROUP BY allocation',
    'SELECT discipline,count(*) n FROM workforce_directory WHERE active GROUP BY discipline ORDER BY n DESC,discipline',
    "SELECT current_project id,customer,project,count(*) n,group_concat(DISTINCT manager) managers FROM workforce_directory WHERE active AND current_project IS NOT NULL GROUP BY current_project ORDER BY n DESC,customer,project",
    'SELECT count(*) total,count(*) FILTER(WHERE recent) recent,count(*) FILTER(WHERE recent AND missing) missing FROM workforce_directory WHERE active',
    'SELECT * FROM monthly_missing_weeks ORDER BY monday,name'
   ].map(sql=>database().prepare(sql)))
   res.json({groups:groups.results,distribution:distribution.results,projects:projects.results,counts:counts.results[0],weeks:missing.results})
 })
 router.get('/',async(req,res)=>{
 const query=z.strictObject({
   allocation:z.enum(['allocated','unallocated','management','internal']).optional(),discipline:z.string().max(100).optional(),
   metric:z.enum(['recent','missing']).optional(),department:z.coerce.number().int().positive().optional(),location:z.coerce.number().int().positive().optional(),
   project:z.coerce.number().int().positive().optional(),customer:z.coerce.number().int().positive().optional(),
   status:z.enum(['active','inactive']).optional(),search:z.string().trim().max(100).default(''),
   page:z.coerce.number().int().min(1).max(10000).default(1),
   limit:z.coerce.number().int().min(1).max(500).default(500),
   sort:z.enum(['name','number']).default('name')
 }).safeParse(req.query)
 if(!query.success)throw new AppError(400,'VALIDATION_FAILED','Invalid directory filters')
 const {search,page,limit,sort}=query.data
 const rows=await database().prepare(`SELECT id,number,name,email,active,departmentId,locationId,designation,joined_on,specialty,allocation,discipline,inactive_reason,count(*) OVER() total FROM workforce_directory employees
 WHERE (instr(lower(name),lower(?1)) OR instr(lower(number),lower(?1)) OR instr(lower(email),lower(?1)) OR ?1='')
 AND (?2 IS NULL OR departmentId=?2) AND (?3 IS NULL OR locationId=?3) AND (?4 IS NULL OR active=?4)
 AND ((?5 IS NULL AND ?6 IS NULL) OR EXISTS(SELECT 1 FROM assignments a JOIN projects p ON p.id=a.projectId
 WHERE a.employeeId=employees.id AND date('now') BETWEEN a.start AND coalesce(a.end,'9999-12-31')
 AND (?5 IS NULL OR a.projectId=?5) AND (?6 IS NULL OR p.customerId=?6)))
 AND (?9 IS NULL OR allocation=?9) AND (?10 IS NULL OR discipline=?10)
 AND (?11 IS NULL OR (recent AND (?11='recent' OR missing)))
 ORDER BY ${sort} COLLATE NOCASE,id LIMIT ?7 OFFSET ?8`).bind(search,query.data.department??null,query.data.location??null,query.data.status?Number(query.data.status==='active'):null,query.data.project??null,query.data.customer??null,limit+1,(page-1)*limit,query.data.allocation??null,query.data.discipline??null,query.data.metric??null).all()
 res.json({success:true,data:rows.results.slice(0,limit),total:rows.results[0]?.total??0,hasNext:rows.results.length>limit})
 })
 router.post('/',async(req,res)=>{
 const input=employeeInput.safeParse(req.body)
 if(!input.success)throw new AppError(400,'VALIDATION_FAILED','Invalid employee details')
 const e=input.data,db=database()
 if(!e.email.endsWith('@example.invalid') && !e.email.endsWith('@veonit.com'))throw new AppError(400,'VALIDATION_FAILED','Internal email required')
 const refs=await db.prepare(`SELECT
 EXISTS(SELECT 1 FROM employees WHERE number=?1) duplicateNumber,
 EXISTS(SELECT 1 FROM employees WHERE email=?2) duplicateEmail,
 EXISTS(SELECT 1 FROM departments WHERE id=?3 AND archived=0) department,
 EXISTS(SELECT 1 FROM locations WHERE id=?4 AND archived=0) location,
 EXISTS(SELECT 1 FROM employees e JOIN role_grants g ON g.employeeId=e.id WHERE e.id=?5 AND e.active AND g.role='rm') manager`)
 .bind(e.number,e.email,e.departmentId,e.locationId,e.managerId).first()
 if(refs?.duplicateNumber)throw new AppError(400,'VALIDATION_FAILED','Employee number already exists.')
 if(refs?.duplicateEmail)throw new AppError(400,'VALIDATION_FAILED','Corporate email already exists.')
 if(!refs?.department||!refs.location)throw new AppError(400,'VALIDATION_FAILED','Selected department or location is no longer available.')
 if(!refs.manager)throw new AppError(400,'VALIDATION_FAILED','Please select a valid Reporting Manager.')
 try{
 await auditedBatch(db,res,null,[
 db.prepare('INSERT INTO employees(number,name,email,departmentId,locationId,management,joined_on,designation,specialty) VALUES(?,?,?,(SELECT id FROM departments WHERE id=? AND archived=0),(SELECT id FROM locations WHERE id=? AND archived=0),?,?,?,?)').bind(e.number,e.name,e.email,e.departmentId,e.locationId,Number(e.management),e.joined??null,e.designation,e.specialty??null),
 db.prepare('INSERT INTO employee_contacts(employee_id,phone) SELECT id,? FROM employees WHERE number=? AND ? IS NOT NULL').bind(e.phone??null,e.number,e.phone??null),
 db.prepare("INSERT INTO reporting_lines(employee_id,manager_id) VALUES((SELECT id FROM employees WHERE number=?),(SELECT e.id FROM employees e JOIN role_grants r ON e.id=r.employeeId WHERE e.id=? AND e.active=1 AND r.role='rm'))").bind(e.number,e.managerId),
 db.prepare("INSERT INTO role_grants(employeeId,role) SELECT id,'employee' FROM employees WHERE number=?").bind(e.number),
 db.prepare("INSERT INTO invitations(employee_id) SELECT id FROM employees WHERE number=?").bind(e.number),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id,resource_ref) SELECT ?,'employee.created',id,'employee/'||id FROM employees WHERE number=?").bind(res.locals.person.id,e.number)
 ])
 }catch(error){if(error instanceof Error && /employees.number/i.test(error.message))throw new AppError(400,'VALIDATION_FAILED','Employee number already exists.')
 if(error instanceof Error && /employees.email/i.test(error.message))throw new AppError(400,'VALIDATION_FAILED','Corporate email already exists.')
 if(error instanceof Error && /constraint|organization unavailable/i.test(error.message))throw new AppError(400,'VALIDATION_FAILED','Check unique employee details and organization references');throw error}
 res.status(201).json({success:true,data:{number:e.number,invitation:'queued'}})
 })
 router.get('/:id/context',async(req,res)=>{
   const parsedId=z.coerce.number().int().positive().safeParse(req.params.id)
   if(!parsedId.success)throw new AppError(400,'VALIDATION_FAILED','Invalid employee ID')
   const id=parsedId.data, db=database()
   if(!await db.prepare('SELECT id FROM employees WHERE id=?').bind(id).first())throw new AppError(404,'NOT_FOUND','Employee unavailable')
   const [departments,locations,contact,reporting,allocations,onboarding,leave,time,activity]=await db.batch([
     db.prepare('SELECT id,name FROM departments WHERE archived=0 ORDER BY name'),
     db.prepare('SELECT id,name FROM locations WHERE archived=0 ORDER BY name'),
     db.prepare('SELECT phone,revision FROM employee_contacts WHERE employee_id=?').bind(id),
     db.prepare('SELECT e.name FROM reporting_lines l JOIN employees e ON e.id=l.manager_id WHERE l.employee_id=?').bind(id),
     db.prepare('SELECT p.name project,m.name manager,a.start,a.end FROM assignments a JOIN projects p ON p.id=a.projectId JOIN employees m ON m.id=a.managerId WHERE a.employeeId=? ORDER BY a.start DESC LIMIT 30').bind(id),
     db.prepare('SELECT title,complete FROM onboarding_items WHERE employee_id=? ORDER BY id DESC LIMIT 30').bind(id),
     db.prepare('SELECT start,end,state FROM leave_requests WHERE employee_id=? ORDER BY start DESC,id DESC LIMIT 30').bind(id),
     db.prepare('SELECT week,state FROM timesheets WHERE employee_id=? ORDER BY week DESC LIMIT 30').bind(id),
     db.prepare('SELECT event,createdAt FROM audit_events WHERE subject_id=? ORDER BY id DESC LIMIT 30').bind(id)
   ])
   const reviewer=await db.prepare('SELECT 1 FROM document_reviewers WHERE employee_id=?').bind(res.locals.person.id).first()
   const requirements=reviewer?await db.prepare('SELECT name,status FROM document_requirements_status WHERE employee_id=? ORDER BY name').bind(id).all():null
   const documents=reviewer?await db.prepare(`SELECT c.name category,d.version,d.created_at,
     CASE WHEN EXISTS(SELECT 1 FROM employee_documents newer WHERE newer.owner=d.owner AND newer.category=d.category AND newer.version>d.version) THEN 'superseded' ELSE d.status END status
     FROM employee_documents d JOIN document_categories c ON c.id=d.category WHERE d.owner=? ORDER BY d.id DESC LIMIT 30`).bind(id).all():null
   res.json({documents:documents?.results,requirements:requirements?.results,departments:departments.results,locations:locations.results,contact:contact.results[0],manager:reporting.results[0],
     allocations:allocations.results,onboarding:onboarding.results,leave:leave.results,time:time.results,activity:activity.results})
 })
 router.patch('/:id',async(req,res)=>{
 const parsed=z.strictObject({name:z.string().trim().min(1).max(100),previousName:z.string().max(100),active:z.boolean(),previousActive:z.boolean(),reason:z.string().trim().max(300).optional(),contact:z.strictObject({phone,revision:z.number().int().nonnegative()}).optional(),discipline:z.strictObject({previous:specialty,value:specialty}).optional(),organization:z.strictObject({
 departmentId:z.number().int().positive(),locationId:z.number().int().positive(),designation:z.string().trim().max(100),
 previousDepartment:z.number().int().positive(),previousLocation:z.number().int().positive(),previousDesignation:z.string().max(100),employmentStart:z.strictObject({date:z.iso.date().nullable(),previous:z.iso.date().nullable()}).optional()
 }).optional()}).safeParse(req.body)
 if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Invalid employee update')
 const v=parsed.data,target=Number(req.params.id),actor=res.locals.person.id,db=database()
 if(!Number.isSafeInteger(target)||(!v.active && target===actor))throw new AppError(400,'VALIDATION_FAILED','Invalid deactivation')
 if(!v.previousActive)throw new AppError(409,'CONFLICT','Inactive records are read-only.')
 const org=v.organization
 const [r]=await auditedBatch(db,res,null,[db.prepare(`UPDATE employees SET name=?,active=?,inactive_reason=coalesce(?,inactive_reason),specialty=CASE WHEN ? THEN ? ELSE specialty END,departmentId=coalesce(?,departmentId),
 locationId=coalesce(?,locationId),designation=coalesce(?,designation),joined_on=CASE WHEN ? THEN ? ELSE joined_on END WHERE id=? AND name=? AND active=?
 AND (?=0 OR specialty IS ?) AND (?=0 OR coalesce((SELECT revision FROM employee_contacts WHERE employee_id=employees.id),0)=?) AND (?=0 OR joined_on IS ?) AND (? IS NULL OR (departmentId=? AND locationId=? AND designation=? AND EXISTS(SELECT 1 FROM departments WHERE id=? AND archived=0)
 AND EXISTS(SELECT 1 FROM locations WHERE id=? AND archived=0) AND (departmentId=? OR NOT EXISTS(SELECT 1 FROM leave_requests WHERE employee_id=employees.id AND state='pending'))))
 AND (?=1 OR (NOT EXISTS(SELECT 1 FROM assignments WHERE (end IS NULL OR end>=date('now')) AND (managerId=? OR employeeId=?)) AND NOT EXISTS(SELECT 1 FROM reporting_lines l JOIN employees e ON e.id=l.employee_id WHERE l.manager_id=? AND e.active=1)))`).bind(v.name,Number(v.active),v.active?null:v.reason??null,Number(!!v.discipline),v.discipline?.value??null,org?.departmentId??null,org?.locationId??null,org?.designation??null,Number(!!org?.employmentStart),org?.employmentStart?.date??null,target,v.previousName,Number(v.previousActive),Number(!!v.discipline),v.discipline?.previous??null,Number(!!v.contact),v.contact?.revision??0,Number(!!org?.employmentStart),org?.employmentStart?.previous??null,
 org?.departmentId??null,org?.previousDepartment??null,org?.previousLocation??null,org?.previousDesignation??null,org?.departmentId??null,org?.locationId??null,org?.departmentId??null,Number(v.active),target,target,target),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id,request_id,resource_ref) SELECT ?,?,?,?,? WHERE changes()=1").bind(actor,v.active?'employee.updated':'employee.deactivated',target,res.locals.requestId,'employee/'+target),
 ...(v.contact?[db.prepare(`INSERT INTO employee_contacts(employee_id,phone) SELECT ?,? WHERE changes()=1
 ON CONFLICT(employee_id) DO UPDATE SET phone=excluded.phone,revision=revision+1`).bind(target,v.contact.phone)]:[])])
 if(!r.meta.changes)throw new AppError(409,'CONFLICT','Resolve active assignments or reporting relationships and reload before retrying')
 res.json({success:true})
 })
 return router
}
