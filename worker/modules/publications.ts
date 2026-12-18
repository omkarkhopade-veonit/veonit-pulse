import {auditedWrite,auditedBatch} from './audited-write.ts'
import {recordQueue} from './record-queue.ts'
import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'
const draft=z.strictObject({kind:z.enum(['announcement','policy']),title:z.string().trim().min(1).max(160),body:z.string().trim().min(1).max(8000),departmentId:z.number().int().positive().nullable(),starts:z.iso.date(),expires:z.iso.date().nullable()}).refine(x=>!x.expires||x.expires>=x.starts)
const visible="p.state='published' AND (p.department_id IS NULL OR p.department_id=?) AND p.starts<=date('now') AND (p.expires IS NULL OR p.expires>=date('now'))"
const bad=()=>new AppError(400,'VALIDATION_FAILED','Invalid publication or stale revision')
export function publications(database:()=>D1Database){
 const router=Router()
 const librarySql=`SELECT p.id,p.kind,p.title,p.body,p.starts,p.expires,p.edition,r.read_at,p.starts queue_date,
 p.kind||' '||p.title name FROM current_publications p LEFT JOIN publication_receipts r ON r.publication_id=p.id AND r.employee_id=?1
 WHERE department_id IS NULL OR department_id=(SELECT departmentId FROM employees WHERE id=?1)`
 for(const kind of ['policy','announcement'] as const)router.use('/library/'+kind,recordQueue(database,`SELECT * FROM (${librarySql}) WHERE kind='${kind}'`))
 router.use('/library',recordQueue(database,librarySql))
 router.get('/',async(_req,res)=>{
 const result=await database().prepare(`SELECT p.id,p.edition,p.title,p.kind,p.body,p.starts,p.expires,r.read_at FROM current_publications p LEFT JOIN publication_receipts r ON r.publication_id=p.id AND r.employee_id=? WHERE ${visible} ORDER BY p.starts DESC,p.id DESC`).bind(res.locals.person.id,res.locals.person.departmentId).all()
 res.json({data:result.results})
 })
 router.get('/:id/download',async(req,res)=>{
 const db=database()
 const [found]=await auditedBatch(db,res,'publication/'+req.params.id,[db.prepare(`SELECT p.id,p.title,p.body FROM current_publications p WHERE p.id=? AND p.kind='policy' AND ${visible}`).bind(req.params.id,res.locals.person.departmentId),
 db.prepare(`INSERT INTO audit_events(actor_id,event,subject_id,metadata)
 SELECT ?,'policy.downloaded',?,json_object('edition',p.edition) FROM current_publications p WHERE p.id=? AND p.kind='policy' AND ${visible}`)
 .bind(res.locals.person.id,res.locals.person.id,req.params.id,res.locals.person.departmentId)])
 const policy=found.results[0]
 if(!policy)throw new AppError(404,'NOT_FOUND','Published policy unavailable')
 res.set({'Content-Type':'text/plain; charset=utf-8','Content-Disposition':'attachment; filename="veonit-policy.txt"','Cache-Control':'private, no-store'}).send(policy.title+'\n\n'+policy.body)
 })
 router.post('/:id/read',async(req,res)=>{
 const result=await auditedWrite(database(),res,null,database().prepare(`INSERT INTO publication_receipts(publication_id,employee_id) SELECT p.id,? FROM current_publications p WHERE p.id=? AND ${visible} ON CONFLICT(publication_id,employee_id) DO UPDATE SET read_at=publication_receipts.read_at`).bind(res.locals.person.id,req.params.id,res.locals.person.departmentId))
 if(!result.meta.changes)throw new AppError(404,'NOT_FOUND','Publication unavailable');res.sendStatus(200)
 })
 router.use((_req,res,next)=>{if(res.locals.admin)return next();res.status(403).json({success:false,error:'Access denied',code:'FORBIDDEN',requestId:res.locals.requestId})})
 const editorlistSql=`SELECT p.*,(SELECT count(*) FROM publication_receipts pr WHERE pr.publication_id=p.id) readers,p.starts queue_date,p.kind||' '||p.title||' '||p.state name,
 EXISTS(SELECT 1 FROM publications next WHERE next.previous_id=p.id) has_successor FROM publications p
 WHERE EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='admin')`
 for(const kind of ['policy','announcement'] as const)router.use('/editor-list/'+kind,recordQueue(database,`SELECT * FROM (${editorlistSql}) WHERE kind='${kind}'`))
 router.use('/editor-list',recordQueue(database,editorlistSql))
 router.get('/manage',async(_req,res)=>res.json({data:(await database().prepare('SELECT * FROM publications ORDER BY id DESC').all()).results}))
 router.post('/',async(req,res)=>{const parsed=draft.safeParse(req.body);if(!parsed.success)throw bad();const v=parsed.data
 await auditedWrite(database(),res,null,database().prepare('INSERT INTO publications(kind,title,body,department_id,starts,expires,author) VALUES(?,?,?,?,?,?,?)').bind(v.kind,v.title,v.body,v.departmentId,v.starts,v.expires,res.locals.person.id));res.sendStatus(201)})
 router.post('/:id/edition',async(req,res)=>{
   const v=z.strictObject({revision:z.number().int().positive()}).safeParse(req.body)
   if(!v.success)throw bad()
   const result=await auditedWrite(database(),res,null,database().prepare(`INSERT INTO publications(kind,title,body,department_id,starts,expires,author,previous_id,family_id,edition)
   SELECT kind,title,body,department_id,date('now'),NULL,?,id,coalesce(family_id,id),edition+1 FROM publications
   WHERE id=? AND kind='policy' AND state IN ('published','archived') AND revision=? ON CONFLICT DO NOTHING`)
   .bind(res.locals.person.id,req.params.id,v.data.revision))
   if(!result.meta.changes)throw new AppError(409,'CONFLICT','Refresh the library and open the latest policy edition')
   res.sendStatus(201)
 })
 router.put('/:id',async(req,res)=>{
 const parsed=draft.safeParse(req.body);if(!parsed.success)throw bad();const v=parsed.data
 const result=await auditedWrite(database(),res,null,database().prepare("UPDATE publications SET title=?,kind=?,body=?,department_id=?,starts=?,expires=?,revision=revision+1 WHERE id=? AND state='draft' AND revision=? AND (previous_id IS NULL OR ?='policy')").bind(v.title,v.kind,v.body,v.departmentId,v.starts,v.expires,req.params.id,req.get('If-Match')??'',v.kind))
 if(!result.meta.changes)throw bad();res.sendStatus(200)})
 router.post('/:id/state',async(req,res)=>{
 const v=z.strictObject({state:z.enum(['published','archived']),revision:z.number().int().positive()}).safeParse(req.body);if(!v.success)throw bad()
 const result=await auditedWrite(database(),res,null,database().prepare('UPDATE publications SET state=?,revision=revision+1 WHERE id=? AND state=? AND revision=?').bind(v.data.state,req.params.id,v.data.state==='published'?'draft':'published',v.data.revision))
 if(!result.meta.changes)throw bad();res.sendStatus(200)})
 return router
}
