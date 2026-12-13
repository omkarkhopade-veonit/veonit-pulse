import {createHash} from 'node:crypto'
import express,{Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'
const unavailable=()=>new AppError(404,'NOT_FOUND','Document unavailable')
export function documents(database:()=>D1Database,bucket:()=>R2Bucket){
 const router=Router()
 router.get('/',async(_req,res)=>{
 const db=database(),actor=res.locals.person.id
 const [cats,docs,reviewer,required]=await db.batch([db.prepare('SELECT id,name FROM document_categories ORDER BY name'),db.prepare(`SELECT d.id,d.owner,d.version,d.bytes,CASE WHEN EXISTS(SELECT 1 FROM employee_documents n WHERE n.owner=d.owner AND n.category=d.category AND n.version>d.version) THEN 'superseded' WHEN d.status='quarantined' THEN coalesce((SELECT CASE r.outcome WHEN 'failed' THEN 'scan_failed' WHEN 'threat' THEN 'threat_detected' ELSE 'scan_pending' END FROM document_scan_jobs j LEFT JOIN document_scan_results r ON r.job_id=j.job_id WHERE j.document_id=d.id),'quarantined') ELSE d.status END status,d.note,c.name category FROM employee_documents d JOIN document_categories c ON c.id=d.category WHERE d.owner=? OR EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=?) ORDER BY d.id DESC`).bind(actor,actor),db.prepare('SELECT 1 FROM document_reviewers WHERE employee_id=?').bind(actor),db.prepare('SELECT category,name,status FROM document_requirements_status WHERE employee_id=? ORDER BY name').bind(actor)])
 res.json({required:required.results,categories:cats.results,documents:docs.results,reviewer:Boolean(reviewer.results.length)})
 })
 router.post('/required',async(req,res)=>{
 if(!res.locals.admin)throw unavailable()
 const v=z.strictObject({employeeId:z.number().int().positive(),category:z.number().int().positive()}).safeParse(req.body)
 if(!v.success)throw new AppError(400,'VALIDATION_FAILED','Invalid document request')
 const result=await database().prepare('INSERT INTO required_documents(employee_id,category,author) SELECT e.id,c.id,? FROM employees e JOIN document_categories c ON c.id=? WHERE e.id=? AND e.active=1 ON CONFLICT DO NOTHING').bind(res.locals.person.id,v.data.category,v.data.employeeId).run()
 if(!result.meta.changes)throw new AppError(409,'CONFLICT','Request already exists or reference unavailable')
 res.sendStatus(201)
 })
 router.post('/category',async(req,res)=>{if(!res.locals.admin)throw unavailable();const name=z.string().trim().min(1).max(100).safeParse(req.body?.name);if(!name.success)throw new AppError(400,'VALIDATION_FAILED','Invalid category')
 const result=await database().prepare('INSERT INTO document_categories(name) VALUES(?) ON CONFLICT DO NOTHING').bind(name.data).run();if(!result.meta.changes)throw new AppError(400,'VALIDATION_FAILED','Category exists');res.sendStatus(201)})
 router.post('/upload/:category',express.raw({type:'application/pdf',limit:'1mb'}),async(req,res)=>{
 // Uploads stay local until scanning, retention and incident response have approved owners.
 if(!import.meta.env.DEV||req.hostname!=='127.0.0.1')throw unavailable()
 if(!Buffer.isBuffer(req.body)||!req.body.subarray(0,5).equals(Buffer.from('%PDF-'))||!req.body.subarray(-1024).includes(Buffer.from('%%EOF')))throw new AppError(400,'VALIDATION_FAILED','A synthetic PDF is required')
 const db=database(),owner=res.locals.person.id,category=Number(req.params.category)
 if(!Number.isSafeInteger(category)||!await db.prepare('SELECT id FROM document_categories WHERE id=?').bind(category).first())throw unavailable()
 const key=crypto.randomUUID()
 const checksum=createHash('sha256').update(req.body).digest('hex')
 await bucket().put(key,req.body,{sha256:checksum})
 try{await db.batch([db.prepare('INSERT INTO employee_documents(owner,category,version,object_key,bytes) SELECT ?,?,coalesce(max(version),0)+1,?,? FROM employee_documents WHERE owner=? AND category=?').bind(owner,category,key,req.body.length,owner,category),
 db.prepare('INSERT INTO document_scan_jobs(job_id,document_id,version,object_key,sha256) SELECT ?,id,version,object_key,? FROM employee_documents WHERE object_key=?').bind(crypto.randomUUID(),checksum,key),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) VALUES(?,'document.quarantined',?)").bind(owner,owner)])}catch(error){await bucket().delete(key);throw error}
 res.status(201).json({success:true,status:'quarantined'})
 })
 router.post('/:id/correction',async(req,res)=>{
 const note=z.string().trim().min(1).max(400).safeParse(req.body?.note);if(!note.success)throw new AppError(400,'VALIDATION_FAILED','Correction instructions required')
 const actor=res.locals.person.id
 const result=await database().prepare("UPDATE employee_documents SET status='correction',note=?,reviewer=? WHERE id=? AND owner<>? AND status IN ('quarantined','pending_review') AND EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=?) AND version=(SELECT max(version) FROM employee_documents x WHERE x.owner=employee_documents.owner AND x.category=employee_documents.category)").bind(note.data,actor,req.params.id,actor,actor).run()
 if(!result.meta.changes)throw unavailable();res.json({success:true})
 })
 router.post('/:id/release',async(req,res)=>{
 const actor=res.locals.person.id
 const result=await database().prepare(`UPDATE employee_documents SET status='verified',reviewer=?
 WHERE id IN (SELECT id FROM releasable_documents WHERE id=? AND owner<>? AND status='pending_review')
 AND EXISTS (SELECT 1 FROM document_reviewers WHERE employee_id=?)`).bind(actor,req.params.id,actor,actor).run()
 if(!result.meta.changes)throw unavailable()
 res.json({success:true})
 })
 router.get('/:id/download',async(req,res)=>{
 // Only an independent scanning/release process may admit a file to verified status.
 const actor=res.locals.person.id
 const file=await database().prepare("SELECT object_key,owner,sha256 FROM releasable_documents WHERE id=? AND reviewer<>owner AND status='verified' AND (owner=? OR EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=?))").bind(req.params.id,actor,actor).first<{object_key:string;owner:number;sha256:string}>()
 if(!file)throw unavailable()
 const object=await bucket().get(file.object_key);if(!object)throw unavailable()
 const bytes=Buffer.from(await object.arrayBuffer())
 if(createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw unavailable()
 const access=await database().prepare(`INSERT INTO audit_events(actor_id,event,subject_id)
 SELECT ?,'document.downloaded',owner FROM releasable_documents WHERE id=? AND sha256=?
 AND status='verified' AND reviewer<>owner AND (owner=? OR EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=?))`)
 .bind(actor,req.params.id,file.sha256,actor,actor).run()
 if(!access.meta.changes)throw unavailable()
 res.set({'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="document.pdf"','Cache-Control':'no-store'}).end(bytes)
 })
 return router
}
