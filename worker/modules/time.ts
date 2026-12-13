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
 router.get('/',async(_req,res)=>{
 const db=database(),id=res.locals.person.id
 const [mine,review,settings]=await db.batch<Record<string,unknown>>([db.prepare('SELECT * FROM timesheets WHERE employee_id=? ORDER BY week DESC').bind(id),
 db.prepare("SELECT t.*,e.name FROM timesheets t JOIN employees e ON e.id=t.employee_id WHERE manager_id=? AND state='submitted' AND t.employee_id<>? AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=? AND role='rm') ORDER BY week").bind(id,id,id),db.prepare('SELECT target_minutes FROM time_settings WHERE id=1')])
 res.json({targetMinutes:settings.results[0]?.target_minutes,mine:mine.results,review:review.results})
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
 WHERE c.internal=0 OR json_extract(j.value,'$.billable')=0
 ), snapshot AS (SELECT json_group_array(json_object('date',day,'billable',billable,'internal',internal,'note',note,'assignment',assignment,'manager',manager,'project',project,'required',internal_project)) lines,
 count(*) n,count(DISTINCT manager) managers,min(manager) manager FROM entries)
 INSERT INTO timesheets(employee_id,week,lines,state,manager_id,target_minutes)
 SELECT ?,?,lines,?,CASE WHEN managers=1 THEN manager END,(SELECT target_minutes FROM time_settings WHERE id=1) FROM snapshot
 WHERE n=? AND (?=0 OR managers=1) AND (?=0 OR EXISTS(SELECT 1 FROM timesheets WHERE employee_id=? AND week=?))
 ON CONFLICT(employee_id,week) DO UPDATE SET lines=excluded.lines,state=excluded.state,manager_id=excluded.manager_id,revision=timesheets.revision+1
 WHERE timesheets.revision=? AND timesheets.state IN ('draft','returned') RETURNING id`
 const row=await database().prepare(command).bind(JSON.stringify(lines),id,id,week,submit?'submitted':'draft',lines.length,Number(submit),revision,id,week,revision).first()
 if(!row)throw invalid('Check assignment dates, revision and state. Weeks spanning different managers require routing review.')
 res.json({success:true,data:row})
 })
 router.post('/:id/decision',async(req,res)=>{
 const v=z.strictObject({revision:z.number().int().positive(),decision:z.enum(['approved','returned']),feedback:z.string().trim().max(600)}).refine(x=>x.decision!=='returned'||x.feedback.length>0).safeParse(req.body)
 if(!v.success)throw invalid('A return requires feedback.')
 const actor=res.locals.person.id
 const result=await database().prepare("UPDATE timesheets SET state=?,feedback=?,decided_at=CURRENT_TIMESTAMP,revision=revision+1 WHERE id=? AND state='submitted' AND revision=? AND manager_id=? AND employee_id<>? AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=? AND role='rm')").bind(v.data.decision,v.data.feedback,req.params.id,v.data.revision,actor,actor,actor).run()
 if(!result.meta.changes)throw new AppError(404,'NOT_FOUND','Submission unavailable')
 res.json({success:true})
 })
 return router
}
