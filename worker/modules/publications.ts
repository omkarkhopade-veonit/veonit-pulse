import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'
const draft=z.strictObject({kind:z.enum(['announcement','policy']),title:z.string().trim().min(1).max(160),body:z.string().trim().min(1).max(8000),departmentId:z.number().int().positive().nullable(),starts:z.iso.date(),expires:z.iso.date().nullable()}).refine(x=>!x.expires||x.expires>=x.starts)
const visible="p.state='published' AND (p.department_id IS NULL OR p.department_id=?) AND p.starts<=date('now') AND (p.expires IS NULL OR p.expires>=date('now'))"
const bad=()=>new AppError(400,'VALIDATION_FAILED','Invalid publication or stale revision')
export function publications(database:()=>D1Database){
 const router=Router()
 router.get('/',async(_req,res)=>{
 const result=await database().prepare(`SELECT p.id,p.title,p.kind,p.body,p.starts,p.expires,r.read_at FROM publications p LEFT JOIN publication_receipts r ON r.publication_id=p.id AND r.employee_id=? WHERE ${visible} ORDER BY p.starts DESC,p.id DESC`).bind(res.locals.person.id,res.locals.person.departmentId).all()
 res.json({data:result.results})
 })
 router.get('/:id/download',async(req,res)=>{
 const policy=await database().prepare(`SELECT p.title,p.body FROM publications p WHERE p.id=? AND p.kind='policy' AND ${visible}`).bind(req.params.id,res.locals.person.departmentId).first<{title:string;body:string}>()
 if(!policy)throw new AppError(404,'NOT_FOUND','Published policy unavailable')
 res.set({'Content-Type':'text/plain; charset=utf-8','Content-Disposition':'attachment; filename="veonit-policy.txt"','Cache-Control':'private, no-store'}).send(policy.title+'\n\n'+policy.body)
 })
 router.post('/:id/read',async(req,res)=>{
 const result=await database().prepare(`INSERT INTO publication_receipts(publication_id,employee_id) SELECT p.id,? FROM publications p WHERE p.id=? AND ${visible} ON CONFLICT(publication_id,employee_id) DO UPDATE SET read_at=publication_receipts.read_at`).bind(res.locals.person.id,req.params.id,res.locals.person.departmentId).run()
 if(!result.meta.changes)throw new AppError(404,'NOT_FOUND','Publication unavailable');res.sendStatus(200)
 })
 router.use((_req,res,next)=>{if(res.locals.admin)return next();res.status(403).json({success:false,error:'Access denied',code:'FORBIDDEN',requestId:res.locals.requestId})})
 router.get('/manage',async(_req,res)=>res.json({data:(await database().prepare('SELECT * FROM publications ORDER BY id DESC').all()).results}))
 router.post('/',async(req,res)=>{const parsed=draft.safeParse(req.body);if(!parsed.success)throw bad();const v=parsed.data
 await database().prepare('INSERT INTO publications(kind,title,body,department_id,starts,expires,author) VALUES(?,?,?,?,?,?,?)').bind(v.kind,v.title,v.body,v.departmentId,v.starts,v.expires,res.locals.person.id).run();res.sendStatus(201)})
 router.put('/:id',async(req,res)=>{
 const parsed=draft.safeParse(req.body);if(!parsed.success)throw bad();const v=parsed.data
 const result=await database().prepare("UPDATE publications SET title=?,kind=?,body=?,department_id=?,starts=?,expires=?,revision=revision+1 WHERE id=? AND state='draft' AND revision=?").bind(v.title,v.kind,v.body,v.departmentId,v.starts,v.expires,req.params.id,req.get('If-Match')??'').run()
 if(!result.meta.changes)throw bad();res.sendStatus(200)})
 router.post('/:id/state',async(req,res)=>{
 const v=z.strictObject({state:z.enum(['published','archived']),revision:z.number().int().positive()}).safeParse(req.body);if(!v.success)throw bad()
 const result=await database().prepare('UPDATE publications SET state=?,revision=revision+1 WHERE id=? AND state=? AND revision=?').bind(v.data.state,req.params.id,v.data.state==='published'?'draft':'published',v.data.revision).run()
 if(!result.meta.changes)throw bad();res.sendStatus(200)})
 return router
}
