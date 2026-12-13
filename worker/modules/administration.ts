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
 router.post('/locations',async(req,res)=>{
  const parsed=z.strictObject({name:z.string().trim().min(1).max(100)}).safeParse(req.body)
  if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Enter a location name')
  const result=await database().prepare('INSERT INTO locations(name) VALUES(?) ON CONFLICT(name) DO NOTHING').bind(parsed.data.name).run()
  if(!result.meta.changes)throw new AppError(409,'CONFLICT','Location exists')
  res.sendStatus(201)
 })
 return router
}
