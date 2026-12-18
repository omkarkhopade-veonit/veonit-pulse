import {auditedWrite,auditedBatch} from './audited-write.ts'
import {recordQueue} from './record-queue.ts'
import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'
const invalid=()=>new AppError(400,'VALIDATION_FAILED','Record changed or invalid input')
export function onboarding(database:()=>D1Database){
 const router=Router()
 router.use('/checklist',recordQueue(database,`SELECT i.id,e.name employee,i.title,i.complete,i.submitted_at,i.correction,i.completed_at,
 e.name||' '||e.number||' '||i.title||' '||CASE i.complete WHEN 1 THEN 'complete' ELSE CASE WHEN i.submitted_at IS NULL THEN 'outstanding' ELSE 'awaiting review' END END name,printf('%012d',i.id) queue_date
 FROM onboarding_items i JOIN employees e ON e.id=i.employee_id WHERE i.employee_id=?1 OR EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='admin')`))
 router.get('/progress',async(_req,res)=>{
 const db=database(),actor=res.locals.person.id
 const rows=await db.prepare(`WITH checklist AS (
 SELECT employee_id,count(*) tasks,sum(complete) done,sum(complete=0 AND submitted_at IS NULL) todo FROM onboarding_items GROUP BY employee_id
 ), docs AS (
 SELECT employee_id,count(*) files,sum(status='verified') verified,sum(status IN ('missing','correction')) missing,
 sum(status='pending_review') reviews,sum(status<>'missing') submitted FROM document_requirements_status GROUP BY employee_id
 )
 SELECT w.name,w.number,w.joined_on,w.recent,coalesce(tasks,0) tasks,coalesce(done,0) done,coalesce(todo,0) todo,
 coalesce(files,0) files,coalesce(verified,0) verified,coalesce(docs.missing,0) missing,coalesce(reviews,0) reviews,
 coalesce(submitted,0) submitted FROM workforce_directory w LEFT JOIN checklist ON checklist.employee_id=w.id
 LEFT JOIN docs ON docs.employee_id=w.id WHERE w.active AND (w.id=? OR ?=1) ORDER BY w.id DESC`).bind(actor,Number(res.locals.admin)).all()
 res.json({rows:rows.results})
 })
 router.get('/',async(_req,res)=>{
 const db=database(),actor=res.locals.person.id
 const [contact,tasks,inbox,employment]=await db.batch([db.prepare('SELECT phone,revision FROM employee_contacts WHERE employee_id=?').bind(actor),
 db.prepare('SELECT i.*,e.name FROM onboarding_items i JOIN employees e ON e.id=i.employee_id WHERE i.employee_id=? OR ?=1 ORDER BY i.complete,i.id DESC').bind(actor,Number(res.locals.admin)),
 db.prepare('SELECT id,message,module,resource_id,created_at,read_at FROM notifications WHERE recipient=? ORDER BY id DESC').bind(actor),
 db.prepare(`SELECT e.joined_on joined,d.name department,l.name location,m.name manager,p.name project,c.name customer
 FROM employees e JOIN departments d ON d.id=e.departmentId JOIN locations l ON l.id=e.locationId
 LEFT JOIN reporting_lines r ON r.employee_id=e.id LEFT JOIN employees m ON m.id=r.manager_id
 LEFT JOIN assignments a ON a.employeeId=e.id AND date('now') BETWEEN a.start AND coalesce(a.end,'9999-12-31')
 LEFT JOIN projects p ON p.id=a.projectId LEFT JOIN customers c ON c.id=p.customerId WHERE e.id=?`).bind(actor)])
 res.json({employment:employment.results[0],contact:contact.results[0]??null,tasks:tasks.results,inbox:inbox.results})
 })
 router.put('/contact',async(req,res)=>{
 const p=z.strictObject({phone:z.string().trim().regex(/^[+0-9() -]{5,30}$/),revision:z.number().int().min(0)}).safeParse(req.body);if(!p.success)throw invalid()
 const id=res.locals.person.id,db=database()
 const [r]=await auditedBatch(db,res,'employee/'+id,[db.prepare('INSERT INTO employee_contacts(employee_id,phone) SELECT ?,? WHERE ?=0 OR EXISTS(SELECT 1 FROM employee_contacts WHERE employee_id=?) ON CONFLICT(employee_id) DO UPDATE SET phone=excluded.phone,revision=revision+1 WHERE revision=?').bind(id,p.data.phone,p.data.revision,id,p.data.revision),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'contact.updated',? WHERE changes()=1").bind(id,id)])
 if(!r.meta.changes)throw invalid();res.json({success:true})
 })
 router.get('/notifications',async(_req,res)=>{
 const id=res.locals.person.id,db=database()
 const [items,counts,news]=await db.batch<Record<string,unknown>>([
 db.prepare('SELECT id,message,module,created_at,read_at FROM notifications WHERE recipient=? ORDER BY id DESC LIMIT 30').bind(id),
 db.prepare('SELECT count(*) unread FROM notifications WHERE recipient=? AND read_at IS NULL').bind(id),
 db.prepare(`SELECT title,count(*) OVER() total FROM current_publications p WHERE kind='announcement'
 AND (department_id IS NULL OR department_id=(SELECT departmentId FROM employees WHERE id=?1))
 AND NOT EXISTS(SELECT 1 FROM publication_receipts WHERE publication_id=p.id AND employee_id=?1)
 ORDER BY starts DESC,id DESC LIMIT 3`).bind(id)])
 res.json({items:items.results,unread:counts.results[0]?.unread,news:res.locals.admin?[]:news.results})
 })
 router.post('/notifications/read-all',async(req,res)=>{
 const through=z.number().int().positive().parse(req.body.through)
 await auditedWrite(database(),res,'notifications/read-all',database().prepare('UPDATE notifications SET read_at=CURRENT_TIMESTAMP WHERE recipient=? AND id<=? AND read_at IS NULL').bind(res.locals.person.id,through))
 res.json({success:true})
 })
 router.post('/notifications/:id/read',async(req,res)=>{const r=await auditedWrite(database(),res,'notification/'+req.params.id,database().prepare('UPDATE notifications SET read_at=coalesce(read_at,CURRENT_TIMESTAMP) WHERE id=? AND recipient=?').bind(req.params.id,res.locals.person.id));if(!r.meta.changes)throw new AppError(404,'NOT_FOUND','Notification unavailable');res.json({success:true})})
 router.post('/tasks/:id/submit',async(req,res)=>{
   const db=database(),actor=res.locals.person.id
   const [change]=await auditedBatch(db,res,'onboarding/'+req.params.id,[db.prepare('UPDATE onboarding_items SET submitted_at=CURRENT_TIMESTAMP,correction=NULL WHERE id=? AND employee_id=? AND complete=0 AND submitted_at IS NULL').bind(req.params.id,actor),
     db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'onboarding.submitted',? WHERE changes()=1").bind(actor,actor)])
   if(!change.meta.changes)throw new AppError(409,'CONFLICT','Checklist item unavailable for submission')
   res.json({success:true})
 })
 router.use((_req,res,next)=>res.locals.admin?next():next(new AppError(403,'FORBIDDEN','Access denied')))
 router.get('/templates',async(_req,res)=>{
 res.json({data:(await database().prepare('SELECT id,title,active FROM onboarding_templates ORDER BY title').all()).results})
 })
 router.post('/templates',async(req,res)=>{
 const parsed=z.strictObject({title:z.string().trim().min(1).max(160)}).safeParse(req.body)
 if(!parsed.success)throw invalid()
 const r=await auditedWrite(database(),res,null,database().prepare('INSERT INTO onboarding_templates(title,author) VALUES(?,?) ON CONFLICT DO NOTHING').bind(parsed.data.title,res.locals.person.id))
 if(!r.meta.changes)throw invalid()
 res.sendStatus(201)
 })
 router.post('/templates/:id/retire',async(req,res)=>{
 const r=await auditedWrite(database(),res,null,database().prepare('UPDATE onboarding_templates SET active=0 WHERE id=? AND active=1').bind(req.params.id))
 if(!r.meta.changes)throw invalid()
 res.sendStatus(200)
 })
 router.get('/invitations',async(_req,res)=>{
 const rows=await database().prepare(`SELECT i.employee_id,i.revision,e.name,i.state,m.login_url FROM invitations i JOIN employees e ON e.id=i.employee_id LEFT JOIN local_invitation_messages m ON m.employee_id=i.employee_id AND m.revision=i.revision WHERE e.active=1 ORDER BY i.employee_id DESC`).all()
 res.json({data:rows.results})
 })
 router.post('/invitations/:id/capture',async(req,res)=>{
 if(!import.meta.env.DEV || req.hostname!=='127.0.0.1')throw new AppError(404,'NOT_FOUND','Local sink unavailable')
 const input=z.strictObject({revision:z.number().int().positive()}).safeParse(req.body)
 if(!input.success)throw invalid()
 const db=database(), id=req.params.id
 const [updated]=await auditedBatch(db,res,'invitation/'+id,[
 db.prepare(`UPDATE invitations SET state='local_capture',revision=revision+1 WHERE employee_id=? AND revision=? AND employee_id IN (SELECT id FROM employees WHERE active=1 AND email LIKE '%@example.invalid')`).bind(id,input.data.revision),
 db.prepare("INSERT INTO local_invitation_messages(employee_id,revision,login_url) SELECT employee_id,revision,? FROM invitations WHERE employee_id=? AND changes()=1").bind(new URL('/login', 'http://127.0.0.1:'+new URL('http://'+req.get('host')).port).href,id),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'invitation.captured',? WHERE changes()=1").bind(res.locals.person.id,id)])
 if(!updated.meta.changes)throw new AppError(409,'CONFLICT','Refresh the invitation before retrying')
 res.sendStatus(201)
 })
 router.post('/tasks',async(req,res)=>{
 const p=z.strictObject({employeeId:z.number().int().positive(),title:z.string().trim().min(1).max(160)}).safeParse(req.body);if(!p.success)throw invalid()
 const r=await auditedWrite(database(),res,null,database().prepare('INSERT INTO onboarding_items(employee_id,title,created_by) SELECT id,?,? FROM employees WHERE id=? AND active=1').bind(p.data.title,res.locals.person.id,p.data.employeeId))
 if(!r.meta.changes)throw invalid();res.sendStatus(201)
 })
 router.post('/tasks/:id/return',async(req,res)=>{
   const input=z.strictObject({reason:z.string().trim().min(1).max(300)}).safeParse(req.body)
   if(!input.success)throw invalid()
   const db=database(),actor=res.locals.person.id
   const [change]=await auditedBatch(db,res,'onboarding/'+req.params.id,[db.prepare('UPDATE onboarding_items SET submitted_at=NULL,correction=? WHERE id=? AND submitted_at IS NOT NULL AND complete=0 AND employee_id<>?').bind(input.data.reason,req.params.id,actor),
     db.prepare("INSERT INTO workflow_history(employee_id,actor,module,record_id,action) SELECT employee_id,?,'onboarding',id,'Checklist correction requested' FROM onboarding_items WHERE id=? AND changes()=1").bind(actor,req.params.id),
     db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'onboarding.returned',employee_id FROM onboarding_items WHERE id=? AND changes()=1").bind(actor,req.params.id)])
   if(!change.meta.changes)throw invalid()
   res.json({success:true})
 })
 router.post('/tasks/:id/verify',async(req,res)=>{
 const r=await auditedWrite(database(),res,'onboarding/'+req.params.id,database().prepare('UPDATE onboarding_items SET complete=1,completed_by=? WHERE id=? AND complete=0 AND employee_id<>?').bind(res.locals.person.id,req.params.id,res.locals.person.id))
 if(!r.meta.changes)throw invalid();res.json({success:true})
 })
 return router
}
