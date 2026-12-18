import {auditedWrite,auditedBatch} from './audited-write.ts'
import {recordQueue} from './record-queue.ts'
import {createHash} from 'node:crypto'
import express,{Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'
const unavailable=()=>new AppError(404,'NOT_FOUND','Document unavailable')
export function documents(database:()=>D1Database,bucket:()=>R2Bucket){
 const router=Router()
 const mayRecover=async(db:D1Database,actor:number,admin:boolean)=>{
   if(!admin||!await db.prepare('SELECT 1 FROM document_reviewers WHERE employee_id=?').bind(actor).first())throw unavailable()
 }
 const listSql=`SELECT d.id,d.owner,d.version,d.bytes,CASE WHEN EXISTS(SELECT 1 FROM employee_documents n WHERE n.owner=d.owner AND n.category=d.category AND n.version>d.version) THEN 'superseded' WHEN d.status='quarantined' THEN coalesce((SELECT CASE r.outcome WHEN 'failed' THEN 'scan_failed' WHEN 'threat' THEN 'threat_detected' ELSE 'scan_pending' END FROM document_scan_jobs j LEFT JOIN document_scan_results r ON r.job_id=j.job_id WHERE j.document_id=d.id),'quarantined') ELSE d.status END status,d.note,c.name category,e.name employee,e.number,d.created_at queue_date FROM employee_documents d JOIN document_categories c ON c.id=d.category JOIN employees e ON e.id=d.owner WHERE d.owner=?1 OR EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=?1)`
 router.use('/records',recordQueue(database,`SELECT docs.*,employee||' '||number||' '||category||' '||status name FROM (${listSql}) docs`))
 router.get('/',async(req,res)=>{
 const db=database(),actor=res.locals.person.id
 const [cats,docs,reviewer,required]=await db.batch([db.prepare('SELECT id,name FROM document_categories ORDER BY name'),db.prepare(req.query.summary==='1'?'SELECT 1 WHERE 0 AND ?1=?1':listSql+' ORDER BY d.id DESC').bind(actor),db.prepare('SELECT 1 FROM document_reviewers WHERE employee_id=?').bind(actor),db.prepare(`SELECT r.category,r.name,CASE WHEN r.status='quarantined' THEN CASE result.outcome WHEN 'threat' THEN 'threat_detected' WHEN 'failed' THEN 'scan_failed' ELSE r.status END ELSE r.status END status,d.created_at,d.note FROM document_requirements_status r LEFT JOIN employee_documents d ON d.owner=r.employee_id AND d.category=r.category AND d.version=(SELECT max(version) FROM employee_documents WHERE owner=r.employee_id AND category=r.category) LEFT JOIN document_scan_jobs job ON job.document_id=d.id LEFT JOIN document_scan_results result ON result.job_id=job.job_id WHERE r.employee_id=? ORDER BY r.name`).bind(actor)])
 res.json({required:required.results,categories:cats.results,documents:docs.results,reviewer:Boolean(reviewer.results.length)})
 })
 router.post('/storage-check',async(req,res)=>{
   const actor=res.locals.person.id, db=database()
   await mayRecover(db,actor,res.locals.admin)
   const input=z.strictObject({cursor:z.string().min(1).max(2048).nullable().optional(),afterId:z.number().int().nonnegative().default(0)}).safeParse(req.body)
   if(!input.success)throw new AppError(400,'VALIDATION_FAILED','Invalid storage page')
   const objects=input.data.cursor===null?{objects:[],truncated:false as const}:await bucket().list({limit:20,cursor:input.data.cursor})
   const keys=JSON.stringify(objects.objects.map(o=>o.key))
   const unknown=await db.prepare(`SELECT count(*) total FROM json_each(?) k WHERE NOT EXISTS
    (SELECT 1 FROM employee_documents WHERE object_key=k.value) AND NOT EXISTS (SELECT 1 FROM document_uploads WHERE object_key=k.value)`).bind(keys).first<{total:number}>()
   const records=await db.prepare('SELECT id,object_key FROM employee_documents WHERE id>? ORDER BY id LIMIT 20').bind(input.data.afterId).all<{id:number;object_key:string}>()
   const missing:number[]=[]
   for(const row of records.results)if(!await bucket().head(row.object_key))missing.push(row.id)
   const pending=await db.prepare('SELECT count(*) total FROM document_uploads WHERE finalized=0').first<{total:number}>()
   await auditedWrite(db,res,'storage/documents',db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) VALUES(?,'storage.checked',?)").bind(actor,actor))
   res.json({untracked:unknown?.total??0,pending:pending?.total??0,missing,
    cursor:objects.truncated?objects.cursor:null,afterId:records.results.at(-1)?.id??input.data.afterId,moreRecords:records.results.length===20})
 })
 router.use('/unfinished',async(_req,res,next)=>{await mayRecover(database(),res.locals.person.id,res.locals.admin);next()},
 recordQueue(database,`SELECT u.rowid id,e.number||' '||c.name name,u.created_at queue_date,e.number employee,c.name category,
 u.base_version,u.bytes FROM document_uploads u JOIN employees e ON e.id=u.owner JOIN document_categories c ON c.id=u.category
 WHERE u.finalized=0 AND EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=?1)`))
 router.post('/recover/:id',async(req,res)=>{
   const db=database(),actor=res.locals.person.id
   await mayRecover(db,actor,res.locals.admin)
   const id=z.coerce.number().int().positive().safeParse(req.params.id)
   if(!id.success)throw unavailable()
   const intent=await db.prepare('SELECT owner,object_key,bytes,sha256 FROM document_uploads WHERE rowid=? AND finalized=0')
     .bind(id.data).first<{owner:number;object_key:string;bytes:number;sha256:string}>()
   if(!intent)throw unavailable()
   const object=await bucket().get(intent.object_key)
   if(!object||object.size!==intent.bytes||createHash('sha256').update(Buffer.from(await object.arrayBuffer())).digest('hex')!==intent.sha256)
     throw new AppError(409,'CONFLICT','Stored bytes unavailable or inconsistent. Ask the owner to retry the original file.')
   try{
     const [result]=await auditedBatch(db,res,null,[
       db.prepare('UPDATE document_uploads SET finalized=1 WHERE rowid=? AND finalized=0').bind(id.data),
       db.prepare('INSERT INTO document_recoveries(document_id,recovered_by) SELECT id,? FROM employee_documents WHERE object_key=? AND changes()=1').bind(actor,intent.object_key),
       db.prepare("INSERT INTO audit_events(actor_id,event,subject_id,request_id,resource_ref) SELECT ?,'document.upload_recovered',?,?,? WHERE changes()=1").bind(actor,intent.owner,res.locals.requestId,'upload/'+id.data)
     ])
     if(!result.meta.changes)throw unavailable()
   }catch(error){
     if(error instanceof Error&&error.message.includes('Upload version conflict'))throw new AppError(409,'CONFLICT','A newer version exists. The older upload remains isolated.')
     throw error
   }
   res.json({status:'quarantined'})
 })
 router.post('/required',async(req,res)=>{
 if(!res.locals.admin)throw unavailable()
 const v=z.strictObject({employeeId:z.number().int().positive(),category:z.number().int().positive()}).safeParse(req.body)
 if(!v.success)throw new AppError(400,'VALIDATION_FAILED','Invalid document request')
 const result=await auditedWrite(database(),res,null,database().prepare('INSERT INTO required_documents(employee_id,category,author) SELECT e.id,c.id,? FROM employees e JOIN document_categories c ON c.id=? WHERE e.id=? AND e.active=1 ON CONFLICT DO NOTHING').bind(res.locals.person.id,v.data.category,v.data.employeeId))
 if(!result.meta.changes)throw new AppError(409,'CONFLICT','Request already exists or reference unavailable')
 res.sendStatus(201)
 })
 router.post('/category',async(req,res)=>{if(!res.locals.admin)throw unavailable();const name=z.string().trim().min(1).max(100).safeParse(req.body?.name);if(!name.success)throw new AppError(400,'VALIDATION_FAILED','Invalid category')
 const result=await auditedWrite(database(),res,null,database().prepare('INSERT INTO document_categories(name) VALUES(?) ON CONFLICT DO NOTHING').bind(name.data));if(!result.meta.changes)throw new AppError(400,'VALIDATION_FAILED','Category exists');res.sendStatus(201)})
 router.post('/upload/:category',express.raw({type:'application/pdf',limit:'1mb'}),async(req,res)=>{
 // Uploads stay local until scanning, retention and incident response have approved owners.
 if(!import.meta.env.DEV||req.hostname!=='127.0.0.1')throw unavailable()
 if(!Buffer.isBuffer(req.body)||!req.body.subarray(0,5).equals(Buffer.from('%PDF-'))||!req.body.subarray(-1024).includes(Buffer.from('%%EOF')))throw new AppError(400,'VALIDATION_FAILED','Choose a valid PDF document.')
 const db=database(),owner=res.locals.person.id,category=Number(req.params.category)
 if(!Number.isSafeInteger(category)||!await db.prepare('SELECT id FROM document_categories WHERE id=?').bind(category).first())throw unavailable()
 const requestKey=z.uuid().safeParse(req.get('Idempotency-Key')??crypto.randomUUID())
 if(!requestKey.success)throw new AppError(400,'VALIDATION_FAILED','Invalid upload request key')
 const checksum=createHash('sha256').update(req.body).digest('hex')
 await auditedWrite(db,res,null,db.prepare(`INSERT INTO document_uploads(owner,request_key,category,object_key,sha256,bytes,base_version)
 SELECT ?,?,?,?,?,?,coalesce(max(version),0) FROM employee_documents WHERE owner=? AND category=?
 ON CONFLICT(owner,request_key) DO NOTHING`).bind(owner,requestKey.data,category,crypto.randomUUID(),checksum,req.body.length,owner,category))
 const upload=await db.prepare('SELECT object_key,sha256,category,finalized FROM document_uploads WHERE owner=? AND request_key=?')
 .bind(owner,requestKey.data).first<{object_key:string;sha256:string;category:number;finalized:number}>()
 if(!upload||upload.category!==category||upload.sha256!==checksum)throw new AppError(409,'CONFLICT','Upload key already used for a different file')
 if(upload.finalized){res.status(200).json({success:true,replayed:true});return}
 // Replays write identical bytes to the same private object. The D1 trigger commits
 // metadata, scan job and audit together; an interrupted attempt remains retryable.
 await bucket().put(upload.object_key,req.body,{sha256:checksum})
 try{
   const finalized=await auditedWrite(db,res,null,db.prepare('UPDATE document_uploads SET finalized=1 WHERE owner=? AND request_key=? AND finalized=0').bind(owner,requestKey.data))
   if(!finalized.meta.changes){res.status(200).json({success:true,replayed:true});return}
 }catch(error){
   if(error instanceof Error&&error.message.includes('Upload version conflict'))throw new AppError(409,'CONFLICT','A newer version exists. Select the file again to start a new upload.')
   throw error
 }
 res.status(201).json({success:true,status:'quarantined'})
 })
 router.post('/:id/correction',async(req,res)=>{
 const note=z.string().trim().min(1).max(400).safeParse(req.body?.note);if(!note.success)throw new AppError(400,'VALIDATION_FAILED','Correction instructions required')
 const actor=res.locals.person.id
 const result=await auditedWrite(database(),res,'document/'+req.params.id,database().prepare("UPDATE employee_documents SET status='correction',note=?,reviewer=? WHERE id=? AND owner<>? AND status IN ('quarantined','pending_review') AND EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=?) AND version=(SELECT max(version) FROM employee_documents x WHERE x.owner=employee_documents.owner AND x.category=employee_documents.category)").bind(note.data,actor,req.params.id,actor,actor))
 if(!result.meta.changes)throw unavailable();res.json({success:true})
 })
 router.post('/:id/release',async(req,res)=>{
 if(!import.meta.env.DEV||req.hostname!=='127.0.0.1')throw unavailable()
 const actor=res.locals.person.id
 const result=await auditedWrite(database(),res,'document/'+req.params.id,database().prepare(`UPDATE employee_documents SET status='verified',reviewer=?
 WHERE id IN (SELECT id FROM releasable_documents WHERE id=? AND owner<>? AND status='pending_review')
 AND EXISTS (SELECT 1 FROM document_reviewers WHERE employee_id=?)`).bind(actor,req.params.id,actor,actor))
 if(!result.meta.changes)throw unavailable()
 res.json({success:true})
 })
 router.get('/:id/download',async(req,res)=>{
 if(!import.meta.env.DEV||req.hostname!=='127.0.0.1')throw unavailable()
 // Only an independent scanning/release process may admit a file to verified status.
 const actor=res.locals.person.id
 const file=await database().prepare("SELECT object_key,owner,sha256 FROM releasable_documents WHERE id=? AND reviewer<>owner AND status='verified' AND (owner=? OR EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=?))").bind(req.params.id,actor,actor).first<{object_key:string;owner:number;sha256:string}>()
 if(!file)throw unavailable()
 const object=await bucket().get(file.object_key);if(!object)throw unavailable()
 const bytes=Buffer.from(await object.arrayBuffer())
 if(createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw unavailable()
 const access=await auditedWrite(database(),res,'document/'+req.params.id,database().prepare(`INSERT INTO audit_events(actor_id,event,subject_id)
 SELECT ?,'document.downloaded',owner FROM releasable_documents WHERE id=? AND sha256=?
 AND status='verified' AND reviewer<>owner AND (owner=? OR EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=?))`)
 .bind(actor,req.params.id,file.sha256,actor,actor))
 if(!access.meta.changes)throw unavailable()
 res.set({'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="document.pdf"','Cache-Control':'no-store'}).end(bytes)
 })
 return router
}
