import {operationalReports,recordExport} from './operational-reports.ts'
import {auditHistory} from './audit-history.ts'
import {auditedWrite,auditedBatch} from './audited-write.ts'
import {reportCsv} from './report-csv.ts'
import {timeReport} from './time-report.ts'
import {recordQueue} from './record-queue.ts'
import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'

export function administration(database:()=>D1Database){
 const router=Router()
 router.use('/audit',auditHistory(database))
 router.use('/routing-exceptions',recordQueue(database,`SELECT e.id,e.name employee,e.number,e.name||' '||e.number name,
 e.name queue_date,
 CASE WHEN a.id IS NULL THEN 'No current allocation' WHEN g.role IS NULL OR rm.active<>1 THEN 'Assignment manager unavailable'
 ELSE 'Organizational manager unavailable' END issue
 FROM employees e LEFT JOIN assignments a ON a.employeeId=e.id AND date('now') BETWEEN a.start AND coalesce(a.end,'9999-12-31')
 LEFT JOIN employees rm ON rm.id=a.managerId LEFT JOIN role_grants g ON g.employeeId=rm.id AND g.role='rm'
 LEFT JOIN reporting_lines l ON l.employee_id=e.id LEFT JOIN employees m ON m.id=l.manager_id
 WHERE e.active=1 AND (a.id IS NULL OR g.role IS NULL OR rm.active<>1 OR m.id IS NULL OR m.active<>1
 OR NOT EXISTS(SELECT 1 FROM role_grants WHERE employeeId=m.id AND role='rm'))
 AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='admin')`))
 router.use('/operational',operationalReports(database))
 router.use('/time-report',timeReport(database))
 const masters={
   departments:"NOT EXISTS(SELECT 1 FROM employees WHERE active=1 AND departmentId=departments.id) AND NOT EXISTS(SELECT 1 FROM leadership_leave_scope WHERE department=departments.id)",
   locations:"NOT EXISTS(SELECT 1 FROM employees WHERE active=1 AND locationId=locations.id)",
   customers:"internal=0 AND NOT EXISTS(SELECT 1 FROM projects WHERE customerId=customers.id AND archived=0)",
   projects:"NOT EXISTS(SELECT 1 FROM assignments WHERE projectId=projects.id AND coalesce(end,'9999-12-31')>=date('now'))"
 }
 const kinds=z.enum(['departments','locations','customers','projects'])
 for(const kind of kinds.options){
   router.use('/masters/'+kind,recordQueue(database,`SELECT id,name,archived,name queue_date FROM ${kind}
     WHERE EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='admin')`))
 }
 router.patch('/masters/:kind/:id',async(req,res)=>{
   const kind=kinds.safeParse(req.params.kind),id=z.coerce.number().int().positive().safeParse(req.params.id)
   const patch=z.strictObject({name:z.string().trim().min(1).max(100),archived:z.boolean(),
     previousName:z.string().max(120),previousArchived:z.boolean()}).safeParse(req.body)
   if(!kind.success||!id.success||!patch.success)throw new AppError(400,'VALIDATION_FAILED','Invalid organization record')
   const table=kind.data,v=patch.data,db=database(),actor=res.locals.person.id
   const parent=table==='projects'?'AND (archived=0 OR EXISTS(SELECT 1 FROM customers WHERE id=projects.customerId AND archived=0))':''
   try{
     const [change]=await auditedBatch(db,res,null,[db.prepare(`UPDATE ${table} SET name=?,archived=? WHERE id=? AND name=? AND archived=?
       AND (?=0 OR archived=1 OR (${masters[table]})) ${parent}`).bind(v.name,Number(v.archived),id.data,v.previousName,Number(v.previousArchived),Number(v.archived)),
       db.prepare("INSERT INTO audit_events(actor_id,event,subject_id,request_id,resource_ref) SELECT ?,?,?,?,? WHERE changes()=1").bind(actor,table+'.updated',actor,res.locals.requestId,table+'/'+id.data)])
     if(!change.meta.changes)throw new AppError(409,'CONFLICT','Record changed or active dependencies prevent this update')
   }catch(error){
     if(error instanceof Error&&/unique constraint/i.test(error.message))throw new AppError(409,'CONFLICT','Name already in use')
     throw error
   }
   res.json({success:true})
 })
 router.get(['/','/totals.json'],async(req,res)=>{
  const db=database()
  const [locations,audit,leave,time]=await db.batch<Record<string,unknown>>([
   db.prepare('SELECT id,name FROM locations ORDER BY name'),
   db.prepare('SELECT a.id,a.event,a.createdAt,e.number AS actor,s.number AS subject FROM audit_events a JOIN employees e ON e.id=a.actor_id JOIN employees s ON s.id=a.subject_id ORDER BY a.id DESC LIMIT 100'),
   db.prepare('SELECT substr(start,1,4) AS period,state,kind,sum(days) AS days FROM leave_requests GROUP BY period,state,kind ORDER BY period DESC,state,kind'),
   db.prepare("SELECT week,state,count(*) AS sheets,sum((SELECT sum(json_extract(value,'$.internal')+json_extract(value,'$.billable')) FROM json_each(lines))) AS minutes FROM timesheets GROUP BY week,state ORDER BY week DESC,state")
  ])
  if(req.path==='/totals.json'){
   const parsed=z.strictObject({year:z.string().regex(/^([0-9]{4})?$/).default('')}).safeParse(req.query)
   if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Use a four-digit reporting year')
   const year=parsed.data.year
   const totals={leave:leave.results.filter(row=>String(row.period).startsWith(year)),time:time.results.filter(row=>String(row.week).startsWith(year))}
   await recordExport(db,res,'workforce-totals-json',totals.leave.length+totals.time.length)
   res.attachment('pulse-workforce-totals.json').json(totals)
   return
  }
  res.json({locations:locations.results,audit:audit.results,leave:leave.results,time:time.results})
 })
 router.get('/totals.csv',async(req,res)=>{
  const parsed=z.strictObject({year:z.string().regex(/^([0-9]{4})?$/).default('')}).safeParse(req.query)
  if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Use a four-digit reporting year')
  const rows=await database().prepare(`SELECT 'leave' metric,substr(start,1,4) period,state,kind unit,sum(days) total
    FROM leave_requests WHERE substr(start,1,4)=?1 OR ?1='' GROUP BY period,state,kind
    UNION ALL SELECT 'timesheet',week,state,'minutes',sum((SELECT sum(json_extract(value,'$.internal')+json_extract(value,'$.billable')) FROM json_each(lines)))
    FROM timesheets WHERE substr(week,1,4)=?1 OR ?1='' GROUP BY week,state ORDER BY metric,period,state,unit`).bind(parsed.data.year).all()
  const columns=['metric','period','state','unit','total']
  const csv=reportCsv(columns,rows.results)
  await recordExport(database(),res,'workforce-totals',rows.results.length)
  res.set({'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="workforce-totals.csv"','Cache-Control':'no-store'}).send(csv)
 })
 router.post('/locations',async(req,res)=>{
  const parsed=z.strictObject({name:z.string().trim().min(1).max(100)}).safeParse(req.body)
  if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Enter a location name')
  const result=await auditedWrite(database(),res,null,database().prepare('INSERT INTO locations(name) VALUES(?) ON CONFLICT(name) DO NOTHING').bind(parsed.data.name))
  if(!result.meta.changes)throw new AppError(409,'CONFLICT','Location exists')
  res.sendStatus(201)
 })
 return router
}
