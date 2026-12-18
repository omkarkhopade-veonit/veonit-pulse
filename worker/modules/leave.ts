import {auditedWrite,auditedBatch} from './audited-write.ts'
import {recordQueue} from './record-queue.ts'
import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'
const invalid=(message:string)=>new AppError(400,'VALIDATION_FAILED',message)
const request=z.strictObject({start:z.iso.date(),end:z.iso.date(),kind:z.enum(['pto','unpaid']),reason:z.string().trim().min(1).max(500)}).refine(x=>x.start<=x.end&&x.start.slice(0,4)===x.end.slice(0,4))
const resolvedDates=`WITH RECURSIVE dates(day) AS (SELECT ? UNION ALL SELECT date(day,'+1 day') FROM dates WHERE day<?),
 resolved AS (SELECT d.day,a.managerId manager, CASE WHEN EXISTS(SELECT 1 FROM json_each(c.working_days) WHERE value=CAST(strftime('%w',d.day) AS INTEGER)) AND h.day IS NULL THEN 1 ELSE 0 END working
 FROM dates d JOIN assignments a ON a.employeeId=? AND d.day BETWEEN a.start AND coalesce(a.end,d.day) JOIN projects p ON p.id=a.projectId
 JOIN calendars c ON c.customer_id=p.customerId AND c.year=CAST(substr(d.day,1,4) AS INTEGER) LEFT JOIN effective_holidays h ON h.customer_id=c.customer_id AND h.day=d.day
 JOIN employees m ON m.id=a.managerId AND m.active=1 JOIN role_grants g ON g.employeeId=m.id AND g.role='rm')`
export function leave(database:()=>D1Database){
 const router=Router()
 // Leadership access requires both a role and an explicit department grant.
 const canReview=`employee_id<>?1 AND ((manager_id=?1 AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='rm')) OR EXISTS(
 SELECT 1 FROM leadership_leave_scope s JOIN role_grants g ON g.employeeId=s.leader AND g.role='leadership'
 JOIN employees subject ON subject.departmentId=s.department WHERE s.leader=?1 AND subject.id=leave_requests.employee_id))`

 router.get('/ledger',async(req,res)=>{
 if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
 const year=z.coerce.number().int().min(1900).max(9999).parse(req.query.year)
 const [people,requests]=await database().batch([
 database().prepare(`SELECT e.number,e.name,e.active,d.name department,g.days entitlement,
 coalesce(sum(l.days) FILTER(WHERE l.state='approved'),0) used,coalesce(sum(l.days) FILTER(WHERE l.state='pending'),0) reserved
 FROM employees e JOIN departments d ON d.id=e.departmentId LEFT JOIN pto_grants g ON g.employee_id=e.id AND g.year=?1
 LEFT JOIN leave_requests l ON l.employee_id=e.id AND l.kind='pto' AND substr(l.start,1,4)=cast(?1 as text)
 GROUP BY e.id ORDER BY e.name`).bind(year),
 database().prepare(`SELECT l.id,e.name,e.number,l.start,l.end,l.kind,l.days,l.state,m.name manager,
 (SELECT createdAt FROM audit_events WHERE resource_ref='leave/'||l.id AND event='leave.applied' LIMIT 1) submitted
 FROM leave_requests l JOIN employees e ON e.id=l.employee_id JOIN employees m ON m.id=l.manager_id WHERE substr(l.start,1,4)=? ORDER BY l.id DESC`).bind(String(year))])
 res.json({people:people.results,requests:requests.results})
 })
 router.use('/history',recordQueue(database,"SELECT id,start,end,kind,days,state,decision_note,start queue_date,kind||' '||state name FROM leave_requests WHERE employee_id=?1"))
 router.use('/review',recordQueue(database,`SELECT leave_requests.*,e.name||' '||e.number name,(SELECT name FROM employees WHERE id=leave_requests.manager_id) manager,(SELECT createdAt FROM audit_events WHERE resource_ref='leave/'||leave_requests.id AND event='leave.applied' LIMIT 1) submitted,start queue_date FROM leave_requests JOIN employees e ON e.id=leave_requests.employee_id WHERE state='pending' AND ${canReview}`))
 router.get('/',async(req,res)=>{
 const id=res.locals.person.id,year=Number(req.query.year??new Date().getUTCFullYear())
 if(!Number.isInteger(year)||year<1900||year>9999)throw invalid('Invalid calendar year')
 const [grants,mine,queue,holidays,journal,adjustments]=await database().batch<Record<string,unknown>>([
 database().prepare('SELECT days FROM pto_grants WHERE employee_id=? AND year=?').bind(id,year),
 database().prepare('SELECT * FROM leave_requests WHERE employee_id=? AND substr(start,1,4)=? ORDER BY id DESC').bind(id,String(year)),
 database().prepare(`SELECT leave_requests.*,e.name FROM leave_requests JOIN employees e ON e.id=leave_requests.employee_id WHERE state='pending' AND ${canReview}`).bind(id),
 database().prepare('SELECT h.day,h.name,(SELECT name FROM customers WHERE id=h.customer_id) calendar FROM effective_holidays h WHERE h.year=? AND EXISTS(SELECT 1 FROM assignments a JOIN projects p ON p.id=a.projectId WHERE a.employeeId=? AND p.customerId=h.customer_id AND h.day BETWEEN a.start AND coalesce(a.end,h.day)) ORDER BY h.day').bind(year,id),
 database().prepare("SELECT j.request_id,j.state,j.reserved_delta,j.used_delta FROM leave_journal j JOIN leave_requests l ON l.id=j.request_id WHERE l.employee_id=? AND substr(l.start,1,4)=? ORDER BY j.id DESC").bind(id,String(year)),
 database().prepare('SELECT previous_days,days,reason,created_at FROM pto_adjustments WHERE employee_id=? AND year=? ORDER BY id DESC').bind(id,year)])
 const total=(state:string)=>mine.results.reduce((n,x)=>n+(x.kind==='pto'&&x.state===state?Number(x.days):0),0)
 const entitlement=Number(grants.results[0]?.days??0),pending=total('pending'),used=total('approved')
 res.json({adjustments:adjustments.results,journal:journal.results,year,entitlement,pending,used,available:entitlement-pending-used,mine:mine.results,review:queue.results,holidays:holidays.results})
 })
 router.get('/estimate',async(req,res)=>{
  const range=z.strictObject({start:z.iso.date(),end:z.iso.date()}).refine(v=>v.start<=v.end&&v.start.slice(0,4)===v.end.slice(0,4)).safeParse(req.query)
  if(!range.success)throw invalid('Choose dates in order within the same year.')
  const {start,end}=range.data
  const estimate=await database().prepare(`${resolvedDates} SELECT sum(working) days FROM resolved
   HAVING count(*)=(SELECT count(*) FROM dates) AND count(DISTINCT manager)=1 AND sum(working)>0`).bind(start,end,res.locals.person.id).first()
  if(!estimate)throw invalid('These dates need a configured working calendar and one active reporting manager.')
  res.json(estimate)
 })
 router.post('/',async(req,res)=>{
 const parsed=request.safeParse(req.body);if(!parsed.success)throw invalid('Choose a valid date range within a configured leave year.')
 const x=parsed.data,id=res.locals.person.id
 // Resolve every date and its applicable calendar in the same SQL statement as the balance reservation.
 try{const row=(await auditedWrite(database(),res,null,database().prepare(`${resolvedDates}
 INSERT INTO leave_requests(employee_id,manager_id,kind,start,end,days,work_dates,reason)
 SELECT ?,min(manager),?,?,?,sum(working),json_group_array(day) FILTER(WHERE working=1),? FROM resolved HAVING count(*)=(SELECT count(*) FROM dates) AND count(DISTINCT manager)=1 AND sum(working)>0 RETURNING id,days`).bind(x.start,x.end,id,id,x.kind,x.start,x.end,x.reason))).results[0]
 if(!row)throw invalid('Dates require a configured calendar, working days and one active internal manager.')
 res.status(201).json({data:row})
 }catch(e){if(e instanceof Error && /leave balance or overlap conflict/.test(e.message))throw invalid('Insufficient paid leave balance or overlapping leave');throw e}
 })
 router.post('/:id/decision',async(req,res)=>{
 const input=z.strictObject({state:z.enum(['approved','rejected','withdrawn']),note:z.string().trim().max(500)}).refine(x=>x.state!=='rejected'||x.note.length>0).safeParse(req.body)
 if(!input.success)throw invalid('Rejection requires a reason')
 const x=input.data,actor=res.locals.person.id
 const scope=x.state==='withdrawn'?'employee_id=?1':canReview
 const result=await auditedWrite(database(),res,null,database().prepare("UPDATE leave_requests SET state=?2,decision_note=?3,actor_id=?1,updated_at=CURRENT_TIMESTAMP WHERE id=?4 AND state='pending' AND "+scope).bind(actor,x.state,x.note,req.params.id))
 if(!result.meta.changes)throw new AppError(404,'NOT_FOUND','Pending request unavailable');res.json({success:true})
 })
 router.get('/calendars',async(req,res)=>{
   if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
   const year=z.coerce.number().int().min(1900).max(9999).safeParse(req.query.year)
   if(!year.success)throw invalid('Select a calendar year')
   const rows=await database().prepare('SELECT c.customer_id,e.name,c.working_days,c.revision FROM calendars c JOIN customers e ON e.id=c.customer_id WHERE c.year=? ORDER BY e.name').bind(year.data).all()
   const history=await database().prepare(`SELECT c.name,h.revision,h.working_days,h.recorded_at,e.name actor FROM calendar_history h
   JOIN customers c ON c.id=h.customer_id LEFT JOIN employees e ON e.id=h.actor WHERE h.year=? ORDER BY c.name,h.revision DESC`).bind(year.data).all()
   const [holidays,changes]=await database().batch([
 database().prepare('SELECT h.*,c.name calendar FROM effective_holidays h JOIN customers c ON c.id=h.customer_id WHERE h.year=? ORDER BY h.day,c.name').bind(year.data),
 database().prepare('SELECT v.day,v.previous_name,v.new_name,v.recorded_at,c.name calendar FROM holiday_changes v JOIN customers c ON c.id=v.customer_id WHERE substr(v.day,1,4)=? ORDER BY v.id DESC').bind(String(year.data))])
 res.json({rows:rows.results,history:history.results,holidays:holidays.results,changes:changes.results})
 })
 router.patch('/calendar',async(req,res)=>{
   if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
   const parsed=z.strictObject({year:z.number().int().min(1900).max(9999),customerId:z.number().int().positive(),revision:z.number().int().positive(),
     workingDays:z.array(z.number().int().min(0).max(6)).min(1).max(7)}).safeParse(req.body)
   if(!parsed.success||new Set(parsed.data.workingDays).size!==parsed.data.workingDays.length)throw invalid('Choose unique working weekdays')
   const v=parsed.data,db=database(),actor=res.locals.person.id
   const [change]=await auditedBatch(db,res,'calendar/'+v.customerId+'/'+v.year,[db.prepare('UPDATE calendars SET working_days=?,revised_by=?,revision=revision+1 WHERE customer_id=? AND year=? AND revision=?')
     .bind(JSON.stringify(v.workingDays),actor,v.customerId,v.year,v.revision),
     db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'calendar.updated',? WHERE changes()=1").bind(actor,actor)])
   if(!change.meta.changes)throw new AppError(409,'CONFLICT','Calendar changed. Reload before saving.')
   res.json({success:true})
 })
 router.post('/calendar',async(req,res)=>{
 if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
 const parsed=z.strictObject({customerId:z.number().int().positive(),year:z.number().int().min(1900).max(9999),workingDays:z.array(z.number().int().min(0).max(6)).min(1).max(7)}).safeParse(req.body)
 if(!parsed.success||new Set(parsed.data.workingDays).size!==parsed.data.workingDays.length)throw invalid('Invalid calendar or duplicate weekday')
 const v=parsed.data
 const result=await auditedWrite(database(),res,'calendar/'+v.customerId+'/'+v.year,database().prepare('INSERT INTO calendars(customer_id,year,working_days,revised_by) SELECT id,?,?,? FROM customers WHERE id=? ON CONFLICT DO NOTHING').bind(v.year,JSON.stringify(v.workingDays),res.locals.person.id,v.customerId))
 if(!result.meta.changes)throw invalid('Customer unavailable or calendar exists')
 res.sendStatus(201)
 })
 router.post('/adjustment',async(req,res)=>{
   if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
   const parsed=z.strictObject({employeeId:z.number().int().positive(),year:z.number().int().min(1900).max(9999),
     previousDays:z.number().int().nonnegative(),days:z.number().int().min(0).max(366),reason:z.string().trim().min(1).max(300)}).safeParse(req.body)
   if(!parsed.success||parsed.data.previousDays===parsed.data.days)throw invalid('Enter the current grant, revised grant and reason')
   const v=parsed.data
   try{
     await auditedWrite(database(),res,null,database().prepare('INSERT INTO pto_adjustments(employee_id,year,previous_days,days,reason,actor) VALUES(?,?,?,?,?,?)')
     .bind(v.employeeId,v.year,v.previousDays,v.days,v.reason,res.locals.person.id))
   }catch(error){
     if(error instanceof Error&&/grant changed|constraint/i.test(error.message))throw new AppError(409,'CONFLICT','Check the current grant and days already reserved or consumed')
     throw error
   }
   res.sendStatus(201)
 })
 router.post('/grant',async(req,res)=>{
 if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
 const parsed=z.strictObject({employeeId:z.number().int().positive(),year:z.number().int().min(1900).max(9999),days:z.number().int().min(0).max(366)}).safeParse(req.body)
 if(!parsed.success)throw invalid('Invalid annual grant')
 const v=parsed.data,db=database()
 const [r]=await auditedBatch(db,res,'entitlement/'+v.employeeId+'/'+v.year,[db.prepare('INSERT INTO pto_grants(employee_id,year,days) SELECT id,?,? FROM employees WHERE id=? AND active=1 ON CONFLICT DO NOTHING').bind(v.year,v.days,v.employeeId),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'pto.granted',? WHERE changes()=1").bind(res.locals.person.id,v.employeeId)])
 if(!r.meta.changes)throw invalid('Employee unavailable or annual grant exists')
 res.sendStatus(201)
 })
 router.patch('/holiday',async(req,res)=>{
 if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
 const input=z.strictObject({customerId:z.number().int().positive(),day:z.iso.date(),revision:z.number().int().nonnegative(),name:z.string().trim().min(1).max(100).nullable()}).safeParse(req.body)
 if(!input.success)throw invalid('Select an existing holiday and enter a valid name.')
 const x=input.data
 const change=await auditedWrite(database(),res,null,database().prepare(`INSERT INTO holiday_changes(customer_id,day,previous_name,new_name,actor)
 SELECT h.customer_id,h.day,h.name,?1,?2 FROM effective_holidays h WHERE h.customer_id=?3 AND h.day=?4 AND h.day>date('now') AND h.revision=?5 AND h.name IS NOT ?1
 AND (?1 IS NOT NULL OR NOT EXISTS(SELECT 1 FROM assignments a JOIN projects p ON p.id=a.projectId WHERE p.customerId=h.customer_id AND h.day BETWEEN a.start AND coalesce(a.end,h.day) AND (
 EXISTS(SELECT 1 FROM leave_requests l WHERE l.employee_id=a.employeeId AND l.state IN ('pending','approved') AND h.day BETWEEN l.start AND l.end)
 OR EXISTS(SELECT 1 FROM timesheets t WHERE t.employee_id=a.employeeId AND h.day BETWEEN t.week AND date(t.week,'+6 days')))))`).bind(x.name,res.locals.person.id,x.customerId,x.day,x.revision))
 if(!change.meta.changes)throw invalid('Use a changed future date entry. Refresh to check revisions, leave or time records before archiving.')
 res.json({success:true})
 })
 router.post('/holiday',async(req,res)=>{
 if(!res.locals.admin){res.status(403).json({success:false,error:'Access denied',code:'FORBIDDEN',requestId:res.locals.requestId});return}
 const parsed=z.strictObject({customerId:z.number().int().positive(),day:z.iso.date(),name:z.string().trim().min(1).max(100)}).safeParse(req.body)
 if(!parsed.success)throw invalid('Invalid holiday');const x=parsed.data
 const result=await auditedWrite(database(),res,null,database().prepare('INSERT INTO holidays(customer_id,year,day,name) SELECT customer_id,year,?,? FROM calendars WHERE customer_id=? AND year=? ON CONFLICT(customer_id,day) DO NOTHING').bind(x.day,x.name,x.customerId,Number(x.day.slice(0,4))))
 if(!result.meta.changes)throw invalid('Calendar unavailable or date already published');res.sendStatus(201)
 })
 return router
}
