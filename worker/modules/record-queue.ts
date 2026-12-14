import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'

// The supplied SELECT is static application SQL with actor scope bound at ?1.
// Each domain projects the employee name and a date as queue_date.
export function recordQueue(database:()=>D1Database, scopedSelect:string){
 const router=Router()
 router.get('/',async(req,res)=>{
   const query=z.strictObject({
     search:z.string().trim().max(100).default(''),
     page:z.coerce.number().int().min(1).max(10000).default(1),
     sort:z.enum(['oldest','newest']).default('oldest')
   }).safeParse(req.query)
   if(!query.success)throw new AppError(400,'VALIDATION_FAILED','Invalid approval queue filters')
   const {search,page,sort}=query.data
   const filtered=`FROM (${scopedSelect}) WHERE instr(lower(name),lower(?2)) OR instr(queue_date,?2) OR ?2=''`
   const order=sort==='oldest'?'ASC':'DESC'
   const db=database(),actor=res.locals.person.id
   const [count,rows]=await db.batch<Record<string,unknown>>([
     db.prepare('SELECT count(*) total '+filtered).bind(actor,search),
     db.prepare(`SELECT * ${filtered} ORDER BY queue_date ${order},id ${order} LIMIT 10 OFFSET ?3`).bind(actor,search,(page-1)*10)
   ])
   res.json({rows:rows.results,total:count.results[0].total})
 })
 return router
}
