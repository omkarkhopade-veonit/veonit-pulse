import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'

export function administration(database:()=>D1Database){
 const router=Router()
 router.get('/',async(_req,res)=>{
  const db=database()
  const [locations,audit,leave,time]=await db.batch([
   db.prepare('SELECT id,name FROM locations ORDER BY name'),
   db.prepare('SELECT a.id,a.event,a.createdAt,e.number AS actor,s.number AS subject FROM audit_events a JOIN employees e ON e.id=a.actor_id JOIN employees s ON s.id=a.subject_id ORDER BY a.id DESC LIMIT 100'),
   db.prepare('SELECT substr(start,1,4) AS period,state,kind,sum(days) AS days FROM leave_requests GROUP BY period,state,kind ORDER BY period DESC,state,kind'),
   db.prepare("SELECT week,state,count(*) AS sheets,sum((SELECT sum(json_extract(value,'$.internal')+json_extract(value,'$.billable')) FROM json_each(lines))) AS minutes FROM timesheets GROUP BY week,state ORDER BY week DESC,state")
  ])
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
  const escape=(value:unknown)=>{
    const raw=String(value??'')
    const safe=/^[\s]*[=+@-]|^[\t\r\n]/.test(raw)?"'"+raw:raw
    return '"'+safe.replaceAll('"','""')+'"'
  }
  const csv=[columns.join(','),...rows.results.map(row=>columns.map(column=>escape(row[column])).join(','))].join('\r\n')
  res.set({'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="workforce-totals.csv"','Cache-Control':'no-store'}).send(csv)
 })
 router.post('/locations',async(req,res)=>{
  const parsed=z.strictObject({name:z.string().trim().min(1).max(100)}).safeParse(req.body)
  if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Enter a location name')
  const result=await database().prepare('INSERT INTO locations(name) VALUES(?) ON CONFLICT(name) DO NOTHING').bind(parsed.data.name).run()
  if(!result.meta.changes)throw new AppError(409,'CONFLICT','Location exists')
  res.sendStatus(201)
 })
 return router
}
