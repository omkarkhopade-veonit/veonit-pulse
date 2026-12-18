import {auditedWrite} from './audited-write.ts'
import {recordQueue} from './record-queue.ts'
import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'
const day=z.strictObject({date:z.iso.date(),billable:z.number().int().nonnegative(),internal:z.number().int().nonnegative(),note:z.string().trim().max(600)}).refine(x=>x.billable+x.internal<=1440 && x.billable+x.internal>0)
export const weekInput=z.strictObject({week:z.iso.date(),revision:z.number().int().nonnegative(),submit:z.boolean(),lines:z.array(day).min(1).max(7)}).refine(x=>{
 const start=Date.parse(x.week)
 return new Date(start).getUTCDay()===1 && new Set(x.lines.map(d=>d.date)).size===x.lines.length && x.lines.every(d=>Date.parse(d.date)>=start && Date.parse(d.date)<start+7*86400000)
})
const invalid=(message:string)=>new AppError(400,'VALIDATION_FAILED',message)
export function time(database:()=>D1Database){
 const router=Router()
 router.use('/history',recordQueue(database,"SELECT id,week,state,week queue_date,state name FROM timesheets WHERE employee_id=?1"))
 router.use('/review',recordQueue(database,`SELECT t.*,e.name,week queue_date FROM timesheets t JOIN employees e ON e.id=t.employee_id WHERE manager_id=?1 AND state='submitted' AND t.employee_id<>?1 AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='rm')`))
 const targetSql="SELECT coalesce((SELECT target_minutes FROM weekly_targets WHERE effective_week<=? ORDER BY effective_week DESC LIMIT 1),target_minutes) target_minutes FROM time_settings WHERE id=1"
 router.post('/target',async(req,res)=>{
   if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
   const parsed=z.strictObject({week:z.iso.date(),minutes:z.number().int().min(1).max(10080)}).safeParse(req.body)
   if(!parsed.success||new Date(parsed.data.week).getUTCDay()!==1)throw invalid('Select a Monday and a valid weekly target')
   const v=parsed.data
   const change=await auditedWrite(database(),res,null,database().prepare(`INSERT INTO weekly_targets(effective_week,target_minutes,actor)
     SELECT ?,?,? WHERE ?>=date('now','-6 days','weekday 1') ON CONFLICT DO NOTHING`).bind(v.week,v.minutes,res.locals.person.id,v.week))
   if(!change.meta.changes)throw new AppError(409,'CONFLICT','Choose a current or future week without a configured target')
   res.sendStatus(201)
 })
 router.get('/',async(req,res)=>{
 const week=z.iso.date().safeParse(req.query.week??new Date().toISOString().slice(0,10));if(!week.success)throw invalid('Invalid week')
 const db=database(),id=res.locals.person.id
 const [mine,review,settings,history,schedule]=await db.batch<Record<string,unknown>>([db.prepare('SELECT * FROM timesheets WHERE employee_id=? AND (? IS NULL OR week=?) ORDER BY week DESC').bind(id,req.query.week?week.data:null,week.data),
 db.prepare("SELECT t.*,e.name FROM timesheets t JOIN employees e ON e.id=t.employee_id WHERE manager_id=? AND state='submitted' AND t.employee_id<>? AND ? IS NULL AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=? AND role='rm') ORDER BY week").bind(id,id,req.query.week?week.data:null,id),db.prepare(targetSql).bind(week.data),
 db.prepare('SELECT t.week,v.revision,v.state,e.name actor,v.created_at,v.feedback FROM timesheet_events v JOIN timesheets t ON t.id=v.sheet JOIN employees e ON e.id=v.actor WHERE t.employee_id=? AND (? IS NULL OR t.week=?) ORDER BY v.id DESC LIMIT 100').bind(id,req.query.week?week.data:null,week.data),
 db.prepare(`WITH RECURSIVE days(day) AS (SELECT ?1 UNION ALL SELECT date(day,'+1 day') FROM days WHERE day<date(?1,'+6 days'))
 SELECT days.day,c.name customer,p.name project,c.internal,h.name holiday,m.name manager,
 EXISTS(SELECT 1 FROM leave_requests l,json_each(l.work_dates) d WHERE l.employee_id=?2 AND l.state='approved' AND d.value=days.day) away,
 CASE WHEN c.internal THEN 1 ELSE coalesce((SELECT mandatory FROM project_timesheet_policy WHERE project_id=p.id AND effective_from<=days.day ORDER BY effective_from DESC LIMIT 1),0) END required
 FROM days LEFT JOIN assignments a ON a.employeeId=?2 AND days.day BETWEEN a.start AND coalesce(a.end,'9999-12-31')
 LEFT JOIN projects p ON p.id=a.projectId LEFT JOIN customers c ON c.id=p.customerId LEFT JOIN employees m ON m.id=a.managerId
 LEFT JOIN effective_holidays h ON h.customer_id=c.id AND h.day=days.day ORDER BY days.day`).bind(week.data,id)])
 res.json({schedule:schedule.results,history:history.results,targetMinutes:settings.results[0]?.target_minutes,mine:mine.results,review:review.results})
 })
 router.post('/',async(req,res)=>{
 const parsed=weekInput.safeParse(req.body);if(!parsed.success)throw invalid('Choose a Monday and valid unique daily entries (maximum 24 hours).')
 const {week,revision,submit,lines}=parsed.data,id=res.locals.person.id
 // Resolve the date-effective assignment inside the write statement so concurrent allocation changes cannot split validation and persistence.
 const command=`WITH entries AS (
 SELECT json_extract(j.value,'$.date') day,json_extract(j.value,'$.billable') billable,json_extract(j.value,'$.internal') internal,json_extract(j.value,'$.note') note,
 a.id assignment,a.managerId manager,p.id project,CASE WHEN c.internal=1 THEN 1 ELSE coalesce((SELECT mandatory FROM project_timesheet_policy policy WHERE policy.project_id=p.id AND policy.effective_from<=json_extract(j.value,'$.date') ORDER BY policy.effective_from DESC LIMIT 1),0) END internal_project FROM json_each(?) j
 JOIN assignments a ON a.employeeId=? AND json_extract(j.value,'$.date') BETWEEN a.start AND coalesce(a.end,'9999-12-31')
 JOIN projects p ON p.id=a.projectId JOIN customers c ON c.id=p.customerId
 WHERE (c.internal=0 OR json_extract(j.value,'$.billable')=0) AND EXISTS(SELECT 1 FROM employees m JOIN role_grants g ON m.id=g.employeeId WHERE m.id=a.managerId AND m.active=1 AND g.role='rm')
 ), snapshot AS (SELECT json_group_array(json_object('date',day,'billable',billable,'internal',internal,'note',note,'assignment',assignment,'manager',manager,'project',project,'required',internal_project)) lines,
 count(*) n,count(DISTINCT manager) managers,min(manager) manager FROM entries)
 INSERT INTO timesheets(employee_id,week,lines,state,manager_id,target_minutes)
 SELECT ?,?,lines,?,CASE WHEN managers=1 THEN manager END,(${targetSql}) FROM snapshot
 WHERE n=? AND (?=0 OR (managers=1 AND 1=(SELECT count(DISTINCT managerId) FROM assignments WHERE employeeId=? AND start<=date(?,'+6 days') AND coalesce(end,'9999-12-31')>=?))) AND (?=0 OR EXISTS(SELECT 1 FROM timesheets WHERE employee_id=? AND week=?))
 ON CONFLICT(employee_id,week) DO UPDATE SET lines=excluded.lines,state=excluded.state,manager_id=excluded.manager_id,revision=timesheets.revision+1
 WHERE timesheets.revision=? AND timesheets.state IN ('draft','returned') RETURNING id`
 const row=(await auditedWrite(database(),res,null,database().prepare(command).bind(JSON.stringify(lines),id,id,week,submit?'submitted':'draft',week,lines.length,Number(submit),id,week,week,revision,id,week,revision))).results[0]
 if(!row)throw invalid('Check assignment dates, revision and state. Weeks spanning different managers require routing review.')
 res.json({success:true,data:row})
 })
 router.post('/:id/decision',async(req,res)=>{
 const v=z.strictObject({revision:z.number().int().positive(),decision:z.enum(['approved','returned']),feedback:z.string().trim().max(600)}).refine(x=>x.decision!=='returned'||x.feedback.length>0).safeParse(req.body)
 if(!v.success)throw invalid('A return requires feedback.')
 const actor=res.locals.person.id
 const result=await auditedWrite(database(),res,null,database().prepare("UPDATE timesheets SET state=?,feedback=?,decided_at=CURRENT_TIMESTAMP,revision=revision+1 WHERE id=? AND state='submitted' AND revision=? AND manager_id=? AND employee_id<>? AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=? AND role='rm')").bind(v.data.decision,v.data.feedback,req.params.id,v.data.revision,actor,actor,actor))
 if(!result.meta.changes)throw new AppError(404,'NOT_FOUND','Submission unavailable')
 res.json({success:true})
 })
 return router
}
