import {auditedWrite} from './audited-write.ts'
import {administration} from './administration.ts'
import {onboarding} from './onboarding.ts'
import {documents} from './documents.ts'
import {overview} from './overview.ts'
import {leave} from './leave.ts'
import {time} from './time.ts'
import {publications} from './publications.ts'
import {operations} from './allocations.ts'
import {directory} from './directory.ts'
import { Router } from 'express'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { drizzle } from 'drizzle-orm/d1'
import { and,eq } from 'drizzle-orm'
import { z } from 'zod'
import { employees,grants,departments } from '../db/schema.ts'
type Bindings={DOCUMENTS:R2Bucket;DB:D1Database;PULSE_FIXTURE_KEY?:string;ACCESS_ISSUER?:string;ACCESS_AUDIENCE?:string}
export function workforce(bindings:()=>Bindings){
 const router=Router()
 let issuerKeys:{origin:string;keys:ReturnType<typeof createRemoteJWKSet>}|undefined
 router.use(async(req,res,next)=>{
 const env=bindings()
 if(!['GET','HEAD','OPTIONS'].includes(req.method) && (req.get('sec-fetch-site')==='cross-site' || (req.get('origin') && req.get('origin')!==req.protocol+'://'+req.get('host')))){
 res.status(403).json({success:false,code:'FORBIDDEN',error:'Cross-origin request denied',requestId:res.locals.requestId});return
 }
 const token=req.get('Cf-Access-Jwt-Assertion')
 let email:string
 try{
 const fixture=req.headers.cookie?.split(';').map(part=>part.trim()).find(part=>part.startsWith('pulse_fixture='))?.slice(14)
 if(import.meta.env.DEV && req.hostname==='127.0.0.1' && env.PULSE_FIXTURE_KEY?.length===64 && fixture){
 res.locals.fixture=true
 const {payload}=await jwtVerify(fixture,new TextEncoder().encode(env.PULSE_FIXTURE_KEY),{issuer:'pulse-local-fixture',audience:'loopback',algorithms:['HS256'],requiredClaims:['exp']})
 if(typeof payload.email==='string'&&/^diya\.d5\d{8}@example\.invalid$/.test(payload.email)&&['demo','lifecycle'].includes(import.meta.env.MODE)){
   const number=payload.email.slice(5,15).toUpperCase()
   const allowed=await env.DB.prepare(`SELECT 1 FROM employees e JOIN pulse_demo_seed s ON s.version=1
    WHERE e.email=? AND e.number=? AND e.name='Diya Kulkarni' AND e.active=1 AND e.management=0
    AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=e.id AND role='employee')
    AND NOT EXISTS(SELECT 1 FROM role_grants WHERE employeeId=e.id AND role<>'employee')
    AND NOT EXISTS(SELECT 1 FROM document_reviewers WHERE employee_id=e.id)`).bind(payload.email,number).first()
   if(!allowed)throw Error()
   email=payload.email
 }else email=z.enum(['admin@example.invalid','employee@example.invalid','leadership@example.invalid','alternate@example.invalid']).parse(payload.email)
 }else{
 if(!token||!env.ACCESS_ISSUER||!env.ACCESS_AUDIENCE)throw Error()
 const issuer=new URL(env.ACCESS_ISSUER)
 if(issuer.protocol!=='https:' || !issuer.hostname.endsWith('.cloudflareaccess.com') || issuer.origin!==env.ACCESS_ISSUER)throw Error()
 if(issuerKeys?.origin!==issuer.origin)issuerKeys={origin:issuer.origin,keys:createRemoteJWKSet(new URL('/cdn-cgi/access/certs',issuer))}
 const keys=issuerKeys.keys
 const {payload}=await jwtVerify(token,keys,{issuer:issuer.origin,audience:env.ACCESS_AUDIENCE,algorithms:['RS256'],requiredClaims:['exp','iat','sub','email']})
 email=z.email().parse(payload.email).toLowerCase()
 if(!email.endsWith('@veonit.com'))throw Error()
 }
 }catch{if(req.method==='GET'&&req.path==='/session'){res.json({authenticated:false});return}res.status(401).json({success:false,error:'Invalid identity',code:'UNAUTHORIZED',requestId:res.locals.requestId});return}
 const db=drizzle(env.DB)
 const person=await db.select().from(employees).where(and(eq(employees.email,email),eq(employees.active,true))).get()
 if(!person){res.status(403).json({success:false,error:'Access denied',code:'FORBIDDEN',requestId:res.locals.requestId});return}
 const roles=await db.select({role:grants.role}).from(grants).where(eq(grants.employeeId,person.id)).all()
 if(!roles.length){res.status(403).json({success:false,error:'Access denied',code:'FORBIDDEN',requestId:res.locals.requestId});return}
 res.locals.person=person
 res.locals.admin=roles.some(grant=>grant.role==='admin')
 next()
 })
 router.post('/logout',(_req,res)=>{
   res.clearCookie('pulse_fixture',{path:'/',httpOnly:true,sameSite:'strict'})
   res.set('Cache-Control','no-store').json({redirect:res.locals.fixture?'/login':'/cdn-cgi/access/logout'})
 })
 router.get('/permissions',async(_req,res)=>{
 const db=bindings().DB,id=res.locals.person.id
 const [roles,departments,reviewer,history]=await db.batch([
  db.prepare('SELECT role FROM role_grants WHERE employeeId=? ORDER BY role').bind(id),
  db.prepare("SELECT d.name FROM leadership_leave_scope s JOIN departments d ON d.id=s.department WHERE s.leader=?1 AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='leadership') ORDER BY d.name").bind(id),
  db.prepare('SELECT 1 FROM document_reviewers WHERE employee_id=?').bind(id),
  db.prepare("SELECT event,createdAt,metadata FROM system_audit_events WHERE subject_id=? AND event IN ('grant.assigned','grant.revoked') ORDER BY id DESC LIMIT 50").bind(id)])
 res.json({roles:roles.results,leaveDepartments:departments.results,documentReviewer:!!reviewer.results.length,history:history.results})
 })
 router.get('/team',async(_req,res)=>{
 const db=bindings().DB,id=res.locals.person.id
 const [rm,units,people]=await db.batch([
 db.prepare("SELECT 1 FROM role_grants WHERE employeeId=? AND role='rm'").bind(id),
 db.prepare(`SELECT d.name,count(l.id) pending FROM leadership_leave_scope s JOIN departments d ON d.id=s.department
 JOIN role_grants g ON g.employeeId=s.leader AND g.role='leadership'
 LEFT JOIN employees e ON e.departmentId=d.id AND e.id<>?1 LEFT JOIN leave_requests l ON l.employee_id=e.id AND l.state='pending'
 WHERE s.leader=?1 GROUP BY d.id ORDER BY d.name`).bind(id),
 db.prepare(`SELECT e.name,e.number,p.name project,
 (SELECT count(*) FROM timesheets WHERE employee_id=e.id AND manager_id=?1 AND state='submitted') sheets,
 (SELECT count(*) FROM leave_requests WHERE employee_id=e.id AND manager_id=?1 AND state='pending') requests,
 (SELECT min(start) FROM leave_requests WHERE employee_id=e.id AND manager_id=?1 AND state='approved' AND start>=date('now')) upcoming
 FROM employees e LEFT JOIN reporting_lines r ON r.employee_id=e.id
 LEFT JOIN assignments a ON a.employeeId=e.id AND date('now') BETWEEN a.start AND coalesce(a.end,date('now'))
 LEFT JOIN projects p ON p.id=a.projectId AND a.managerId=?1
 WHERE e.active AND e.id<>?1 AND (r.manager_id=?1 OR a.managerId=?1)
 AND EXISTS(SELECT 1 FROM role_grants WHERE employeeId=?1 AND role='rm') ORDER BY e.name`).bind(id)])
 if(!rm.results.length&&!units.results.length){res.status(403).json({error:'Team access unavailable'});return}
 res.json({units:units.results,people:people.results})
 })
 router.get('/session',(_req,res)=>res.json({authenticated:true,workspace:res.locals.admin?'admin':'employee'}))
 router.use('/publications',publications(()=>bindings().DB))
 router.use('/overview',overview(()=>bindings().DB))
 router.use('/leave',leave(()=>bindings().DB))
 router.use('/documents',documents(()=>bindings().DB,()=>bindings().DOCUMENTS))
 router.use('/onboarding',onboarding(()=>bindings().DB))
 router.use('/time',time(()=>bindings().DB))
 router.use('/operations',operations(()=>bindings().DB))
 router.get('/me',(_req,res)=>res.json({success:true,data:res.locals.person,workspace:res.locals.admin?'admin':'employee'}))
 router.use((_req,res,next)=>{if(res.locals.admin)return next();res.status(403).json({success:false,error:'Access denied',code:'FORBIDDEN',requestId:res.locals.requestId})})
 router.use('/administration',administration(()=>bindings().DB))
 router.use('/employees',directory(()=>bindings().DB))
 router.get('/departments',async(_req,res)=>res.json({success:true,data:await drizzle(bindings().DB).select().from(departments).orderBy(departments.name)}))
 router.post('/departments',async(req,res)=>{
 const parsed=z.strictObject({name:z.string().trim().min(1).max(100)}).safeParse(req.body)
 if(!parsed.success){res.status(400).json({success:false,error:'Invalid department',code:'VALIDATION_FAILED',requestId:res.locals.requestId});return}
 const database=bindings().DB
 const write=await auditedWrite(database,res,null,database.prepare('INSERT INTO departments(name) VALUES(?) ON CONFLICT DO NOTHING RETURNING id,name').bind(parsed.data.name))
 const row=write.results[0]
 if(!row){res.status(409).json({success:false,error:'Department exists',code:'CONFLICT',requestId:res.locals.requestId});return}
 res.status(201).json({success:true,data:row})
 })
 return router
}
