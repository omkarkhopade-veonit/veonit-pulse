import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'

const filters=z.strictObject({
 search:z.string().trim().max(100).default(''),actor:z.string().trim().max(64).optional(),
 action:z.string().trim().max(100).optional(),resourceType:z.string().trim().max(64).optional(),
 resourceId:z.string().trim().max(128).optional(),requestId:z.uuid().optional(),
 from:z.iso.date().optional(),to:z.iso.date().optional(),
 page:z.coerce.number().int().min(1).max(10000).default(1),sort:z.enum(['oldest','newest']).default('newest')
}).refine(v=>!v.from||!v.to||v.from<=v.to)

export function auditHistory(database:()=>D1Database){
 const router=Router()
 router.get('/',async(req,res)=>{
   if(!res.locals.admin)throw new AppError(403,'FORBIDDEN','Access denied')
   const parsed=filters.safeParse(req.query)
   if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Invalid audit filters')
   const v=parsed.data,db=database()
   const source=`FROM (
    SELECT a.id,a.event,a.createdAt queue_date,a.request_id,a.resource_ref,a.metadata,e.number actor,s.number subject
    FROM audit_events a JOIN employees e ON e.id=a.actor_id JOIN employees s ON s.id=a.subject_id
    UNION ALL
    SELECT -a.id,a.event,a.createdAt,a.request_id,a.resource_ref,a.metadata,coalesce(e.number,a.source),s.number
    FROM system_audit_events a LEFT JOIN employees e ON e.id=a.actor_id LEFT JOIN employees s ON s.id=a.subject_id
   ) WHERE (?1='' OR instr(lower(actor||' '||coalesce(subject,'')||' '||event||' '||coalesce(resource_ref,'')||' '||coalesce(request_id,'')),lower(?1)))
   AND (?2 IS NULL OR actor=?2) AND (?3 IS NULL OR event=?3)
   AND (?4 IS NULL OR substr(resource_ref,1,instr(resource_ref,'/')-1)=?4)
   AND (?5 IS NULL OR substr(resource_ref,instr(resource_ref,'/')+1)=?5)
   AND (?6 IS NULL OR request_id=?6) AND (?7 IS NULL OR queue_date>=?7)
   AND (?8 IS NULL OR queue_date<date(?8,'+1 day'))`
   const values=[v.search,v.actor??null,v.action??null,v.resourceType??null,v.resourceId??null,v.requestId??null,v.from??null,v.to??null]
   const order=v.sort==='newest'?'DESC':'ASC'
   const [count,list]=await db.batch<Record<string,unknown>>([db.prepare('SELECT count(*) total '+source).bind(...values),
    db.prepare(`SELECT * ${source} ORDER BY queue_date ${order},id ${order} LIMIT 10 OFFSET ?9`).bind(...values,(v.page-1)*10)])
   res.json({total:count.results[0].total,rows:list.results})
 })
 return router
}
