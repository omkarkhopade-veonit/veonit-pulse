import {auditedWrite,auditedBatch} from './audited-write.ts'
import {recordQueue} from './record-queue.ts'
import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'
const id=z.number().int().positive()
const name=z.string().trim().min(1).max(120)
const input=z.strictObject({employeeId:id,projectId:id,managerId:id,start:z.iso.date()})
const history=`SELECT a.id,a.projectId,e.number,e.name AS employee,p.name AS project,c.name AS customer,m.name AS manager,a.start,a.end,
 CASE WHEN e.management THEN 'Management' WHEN c.internal THEN 'Internal' ELSE 'Billable' END classification
 FROM assignments a JOIN employees e ON e.id=a.employeeId JOIN projects p ON p.id=a.projectId JOIN customers c ON c.id=p.customerId JOIN employees m ON m.id=a.managerId`
function rejected(){return new AppError(400,'VALIDATION_FAILED','Check the dates, employee, project and active internal manager. Relieve any existing assignment first.')}
export function operations(database:()=>D1Database){
 const router=Router()
 router.use('/assignments',recordQueue(database,`SELECT h.*,h.start queue_date,h.employee||' '||h.number||' '||h.project||' '||h.customer||' '||h.manager name
 FROM (${history} WHERE a.employeeId=?1 OR EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='admin')) h`))
 router.get('/reporting-history',async(_req,res)=>{
 const rows=await database().prepare(`SELECT h.employee_id,h.revision,e.name AS employee,m.name AS manager,h.effective_from,h.effective_to
 FROM reporting_history h JOIN employees e ON e.id=h.employee_id JOIN employees m ON m.id=h.manager_id WHERE h.employee_id=? OR ?=1 ORDER BY h.employee_id,h.revision DESC`).bind(res.locals.person.id,Number(res.locals.admin)).all()
 res.json({data:rows.results})
 })
 router.get('/my-allocations',async(_req,res)=>res.json({data:(await database().prepare(history+' WHERE a.employeeId=? ORDER BY a.start DESC').bind(res.locals.person.id).all()).results}))
 router.use((_req,res,next)=>{if(res.locals.admin)return next();res.status(403).json({success:false,error:'Access denied',code:'FORBIDDEN',requestId:res.locals.requestId})})
 router.get('/',async(req,res)=>{
 const results=await database().batch([
 'SELECT id,name,internal FROM customers WHERE archived=0 ORDER BY name',"SELECT p.id,p.name,p.customerId,EXISTS(SELECT 1 FROM calendars WHERE customer_id=p.customerId AND year=strftime('%Y','now')) calendar,coalesce((SELECT mandatory FROM project_timesheet_policy WHERE project_id=p.id AND effective_from<=date('now') ORDER BY effective_from DESC LIMIT 1),0) mandatory FROM projects p WHERE p.archived=0 ORDER BY name",
 'SELECT id,name,number FROM employees WHERE active=1 ORDER BY name',
 "SELECT e.id,e.name FROM employees e JOIN role_grants g ON e.id=g.employeeId WHERE e.active=1 AND g.role='rm' ORDER BY e.name",
 history+(req.query.current==='1'?" WHERE e.active AND date('now') BETWEEN a.start AND coalesce(a.end,'9999-12-31')":"")+' ORDER BY a.start DESC,a.id DESC'
 ].map(sql=>database().prepare(sql)))
 const [customers,projects,employees,managers,assignments]=results.map(r=>r.results)
 res.json({data:{customers,projects,employees,managers,assignments}})
 })
 router.post('/customers',async(req,res)=>{const v=z.strictObject({name}).safeParse(req.body);if(!v.success)throw rejected()
 const result=await auditedWrite(database(),res,null,database().prepare('INSERT INTO customers(name,internal) VALUES(?,0) ON CONFLICT(name) DO NOTHING').bind(v.data.name))
 if(!result.meta.changes)throw new AppError(400,'VALIDATION_FAILED','A customer with that name already exists.');res.sendStatus(201)})
 router.post('/projects',async(req,res)=>{const v=z.strictObject({customerId:id,name}).safeParse(req.body);if(!v.success)throw rejected()
 const result=await auditedWrite(database(),res,null,database().prepare('INSERT INTO projects(name,customerId) SELECT ?,id FROM customers WHERE id=? AND archived=0 ON CONFLICT(customerId,name) DO NOTHING').bind(v.data.name,v.data.customerId))
 if(!result.meta.changes)throw new AppError(400,'VALIDATION_FAILED','Choose an active customer and a unique project name.');res.sendStatus(201)})
 router.post('/timesheet-policy',async(req,res)=>{
 const v=z.strictObject({projectId:id,effectiveFrom:z.iso.date(),mandatory:z.enum(['required','optional'])}).safeParse(req.body)
 if(!v.success)throw rejected()
 const db=database(),p=v.data
 const [r]=await auditedBatch(db,res,'project/'+p.projectId,[db.prepare(`INSERT INTO project_timesheet_policy(project_id,effective_from,mandatory,author)
 SELECT p.id,?,?,? FROM projects p JOIN customers c ON c.id=p.customerId WHERE p.id=? AND p.archived=0 AND c.internal=0 AND ?>=date('now') ON CONFLICT DO NOTHING`).bind(p.effectiveFrom,Number(p.mandatory==='required'),res.locals.person.id,p.projectId,p.effectiveFrom),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'timesheet.policy_set',? WHERE changes()=1").bind(res.locals.person.id,res.locals.person.id)])
 if(!r.meta.changes)throw rejected()
 res.sendStatus(201)
 })
 router.post('/reporting-manager',async(req,res)=>{
 const parsed=z.strictObject({employeeId:id,managerId:id,revision:z.number().int().min(0)}).safeParse(req.body)
 if(!parsed.success)throw rejected()
 const v=parsed.data,db=database()
 try {
 const [write]=await auditedBatch(db,res,'employee/'+v.employeeId,[db.prepare(`INSERT INTO reporting_lines(employee_id,manager_id)
 SELECT e.id,m.id FROM employees e JOIN employees m ON m.id=? JOIN role_grants g ON g.employeeId=m.id AND g.role='rm'
 WHERE e.id=? AND e.active=1 AND m.active=1 AND e.id<>m.id AND (?=0 OR EXISTS(SELECT 1 FROM reporting_lines WHERE employee_id=e.id))
 AND NOT EXISTS(WITH RECURSIVE chain(id) AS(SELECT m.id UNION SELECT r.manager_id FROM reporting_lines r JOIN chain c ON r.employee_id=c.id) SELECT 1 FROM chain WHERE id=e.id)
 ON CONFLICT(employee_id) DO UPDATE SET manager_id=excluded.manager_id,revision=reporting_lines.revision+1 WHERE reporting_lines.revision=? AND reporting_lines.manager_id<>excluded.manager_id`).bind(v.managerId,v.employeeId,v.revision,v.revision),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'reporting.updated',? WHERE changes()=1").bind(res.locals.person.id,v.employeeId)])
 if(!write.meta.changes)throw rejected()
 }catch(e){if(e instanceof Error&&/invalid reporting change/.test(e.message))throw rejected();throw e}
 res.sendStatus(200)
 })
 router.post('/archive',async(req,res)=>{
 const v=z.strictObject({kind:z.enum(['customer','project']),recordId:id}).safeParse(req.body)
 if(!v.success)throw rejected()
 const sql=v.data.kind==='customer'?`UPDATE customers SET archived=1 WHERE id=? AND archived=0 AND internal=0 AND NOT EXISTS(SELECT 1 FROM projects WHERE customerId=customers.id AND archived=0)`:
 `UPDATE projects SET archived=1 WHERE id=? AND archived=0 AND NOT EXISTS(SELECT 1 FROM assignments WHERE projectId=projects.id AND coalesce(end,'9999-12-31')>=date('now'))`
 const db=database()
 const [result]=await auditedBatch(db,res,v.data.kind+'s/'+v.data.recordId,[db.prepare(sql).bind(v.data.recordId),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id,metadata) SELECT ?,?,?,json_object('archived',1) WHERE changes()=1").bind(res.locals.person.id,v.data.kind+'.archived',res.locals.person.id)])
 if(!result.meta.changes)throw new AppError(409,'CONFLICT','Resolve active projects or assignments first')
 res.sendStatus(200)
 })
 router.post('/assign',async(req,res)=>{
 const v=input.safeParse(req.body);if(!v.success)throw rejected()
 const a=v.data,db=database()
 try{await auditedBatch(db,res,null,[
 db.prepare('INSERT INTO assignments(employeeId,projectId,managerId,start) VALUES(?,?,?,?)').bind(a.employeeId,a.projectId,a.managerId,a.start),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id,resource_ref,metadata) SELECT ?,'allocation.assigned',employeeId,'allocation/'||id,json_object('project',projectId,'manager',managerId,'start',start) FROM assignments WHERE employeeId=? AND start=?").bind(res.locals.person.id,a.employeeId,a.start)
 ])}catch(e){if(e instanceof Error && /constraint|allocation denied/i.test(e.message))throw rejected();throw e}
 res.sendStatus(201)})
 router.post('/relieve',async(req,res)=>{
 const v=z.strictObject({assignmentId:id,end:z.iso.date()}).safeParse(req.body);if(!v.success)throw rejected()
 const db=database(),a=v.data
 const [update]=await auditedBatch(db,res,'allocation/'+a.assignmentId,[db.prepare('UPDATE assignments SET end=? WHERE id=? AND end IS NULL AND start<=?').bind(a.end,a.assignmentId,a.end),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'allocation.relieved',employeeId FROM assignments WHERE id=? AND changes()=1").bind(res.locals.person.id,a.assignmentId)])
 if(!update.meta.changes)throw rejected();res.sendStatus(200)})
 return router
}
