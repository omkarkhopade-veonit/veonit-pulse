import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'
import {reportCsv} from './report-csv.ts'

const id=z.coerce.number().int().positive().optional()
const query=z.strictObject({
 report:z.enum(['workforce','allocations','leave','adjustments','compliance','onboarding']),
 employee:id,department:id,customer:id,project:id,state:z.string().trim().max(32).optional(),
 from:z.iso.date().optional(),to:z.iso.date().optional(),
 page:z.coerce.number().int().min(1).max(10000).default(1)
}).refine(v=>!v.from||!v.to||v.from<=v.to)
const sources={
 workforce:`SELECT e.id,e.id employee_id,e.joined_on day,CASE WHEN e.active THEN 'active' ELSE 'inactive' END state,
 NULL customer_id,NULL project_id,1 quantity FROM employees e`,
 allocations:`SELECT a.id,a.employeeId employee_id,a.start day,
 CASE WHEN a.start>date('now') THEN 'scheduled' WHEN a.end<date('now') THEN 'relieved' ELSE 'current' END state,
 p.customerId customer_id,p.id project_id,1 quantity FROM assignments a JOIN projects p ON p.id=a.projectId`,
 leave:`SELECT l.id,l.employee_id,l.start day,l.state,NULL customer_id,NULL project_id,l.days quantity FROM leave_requests l`,
 adjustments:`SELECT id,employee_id,substr(created_at,1,10) day,'adjusted' state,NULL customer_id,NULL project_id,days-previous_days quantity FROM pto_adjustments`,
 compliance:`SELECT employee_id id,employee_id,week day,'missing' state,NULL customer_id,NULL project_id,1 quantity FROM outstanding_required_weeks`,
 onboarding:`SELECT id,employee_id,substr(coalesce(completed_at,submitted_at),1,10) day,
 CASE WHEN complete THEN 'complete' WHEN submitted_at IS NOT NULL THEN 'review' ELSE 'outstanding' END state,
 NULL customer_id,NULL project_id,1 quantity FROM onboarding_items`
}
export function operationalReports(database:()=>D1Database){
 const router=Router()
 router.get(['/','/export.csv'],async(req,res)=>{
  if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
  const parsed=query.safeParse(req.query)
  if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Check the report and filters')
  const v=parsed.data
  if(v.report!=='allocations'&&(v.project||v.customer))throw new AppError(400,'VALIDATION_FAILED','Project and customer filters apply to allocations')
  const source=`FROM (${sources[v.report]}) r JOIN employees e ON e.id=r.employee_id JOIN departments d ON d.id=e.departmentId
   LEFT JOIN projects p ON p.id=r.project_id LEFT JOIN customers c ON c.id=r.customer_id
   WHERE (?1 IS NULL OR r.employee_id=?1) AND (?2 IS NULL OR e.departmentId=?2)
   AND (?3 IS NULL OR r.customer_id=?3) AND (?4 IS NULL OR r.project_id=?4)
   AND (?5 IS NULL OR r.state=?5) AND (?6 IS NULL OR r.day>=?6) AND (?7 IS NULL OR r.day<=?7)`
  const db=database(),exporting=req.path==='/export.csv'
  const args=[v.employee??null,v.department??null,v.customer??null,v.project??null,v.state??null,v.from??null,v.to??null]
  const [summary,rows]=await db.batch<Record<string,unknown>>([
   db.prepare('SELECT count(*) records,coalesce(sum(r.quantity),0) total '+source).bind(...args),
   db.prepare(`SELECT r.id,e.number employee,d.name department,c.name customer,p.name project,r.day,r.state,r.quantity ${source}
   ORDER BY r.day DESC,r.id DESC LIMIT ?8 OFFSET ?9`).bind(...args,exporting?5001:25,exporting?0:(v.page-1)*25)])
  if(!exporting){res.json({summary:summary.results[0],rows:rows.results});return}
  if(rows.results.length>5000)throw new AppError(400,'VALIDATION_FAILED','Narrow the export to 5000 records')
  const csv=reportCsv(['id','employee','department','customer','project','day','state','quantity'],rows.results)
  await recordExport(db,res,'operational-'+v.report,rows.results.length)
  res.set({'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="workforce-report.csv"'}).send(csv)
 })
 return router
}

import type {Response} from 'express'
export async function recordExport(db:D1Database,res:Response,report:string,rows:number){
 const actor=res.locals.person.id
 await db.prepare(`INSERT INTO audit_events(actor_id,event,subject_id,request_id,resource_ref,metadata)
 VALUES(?,'report.exported',?,?,?,json_object('rows',?))`).bind(actor,actor,res.locals.requestId,'report/'+report,rows).run()
}
