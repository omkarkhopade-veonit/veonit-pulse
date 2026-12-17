import express from 'express'
import {documents} from '../worker/modules/documents'
import {it,expect} from 'vitest'
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {readFile} from 'node:fs/promises'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {SignJWT} from 'jose'
import {createApp} from '../worker/app'
import {workforce} from '../worker/modules/workforce'

it('rechecks active membership and grants for the same signed cookie after offboarding',async()=>{
 const runtime=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response()}}',
   compatibilityDate:'2026-12-08',d1Databases:['DB'],r2Buckets:['DOCUMENTS']}))
 try{
   const db=await runtime.getD1Database('DB'),bucket=await runtime.getR2Bucket('DOCUMENTS')
   const {readdir}=await import('node:fs/promises')
   const file=(await readdir('migrations')).find(f=>f.startsWith('0000'))
   if(!file)throw Error('Foundation migration unavailable')
   const sql=await readFile('migrations/'+file,'utf8')
   for(const statement of sql.split('--> statement-breakpoint'))if(statement.trim())await db.prepare(statement.trim()).run()
   await db.batch([
     db.prepare("INSERT INTO departments(id,name) VALUES(1,'Synthetic')"),
     db.prepare("INSERT INTO locations(id,name) VALUES(1,'Synthetic')"),
     db.prepare("INSERT INTO employees(id,number,email,name,departmentId,locationId) VALUES(1,'TEST','employee@example.invalid','Synthetic',1,1)"),
     db.prepare("INSERT INTO role_grants VALUES(1,'employee')")
   ])
   const key=randomBytes(32).toString('hex')
   const token=await new SignJWT({email:'employee@example.invalid',role:'admin'}).setProtectedHeader({alg:'HS256'})
     .setIssuer('pulse-local-fixture').setAudience('loopback').setExpirationTime('5m').sign(new TextEncoder().encode(key))
   const server=createApp(()=>{},workforce(()=>({DB:db,DOCUMENTS:bucket,PULSE_FIXTURE_KEY:key}))).listen(0,'127.0.0.1')
   try{
     await once(server,'listening')
     const address=server.address()
     if(!address||typeof address==='string')throw Error('No test listener')
     const get=(route:string)=>fetch('http://127.0.0.1:'+address.port+'/api/v1/workforce/'+route,{headers:{cookie:'pulse_fixture='+token}})
     expect((await get('me')).status).toBe(200)
     expect((await get('employees')).status).toBe(403)
     await db.prepare('UPDATE employees SET active=0 WHERE id=1').run()
     expect((await get('me')).status).toBe(403)
     await db.prepare('UPDATE employees SET active=1 WHERE id=1').run()
     await db.prepare('DELETE FROM role_grants WHERE employeeId=1').run()
     expect((await get('me')).status).toBe(403)
   }finally{server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()))}
 }finally{await runtime.dispose()}
},30000)

it('retries a failed object write without creating a phantom document or a second version',async()=>{
 const runtime=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {}',
   compatibilityDate:'2026-12-08',d1Databases:['DB'],r2Buckets:['DOCUMENTS']}))
 try{
   const db=await runtime.getD1Database('DB'),bucket=await runtime.getR2Bucket('DOCUMENTS')
   const {readdir}=await import('node:fs/promises')
   const files=(await readdir('migrations')).filter(name=>/^(0000|0001|0006|0015|0016|0029)_/.test(name)).sort()
   for(const file of files){
     const sql=(await readFile('migrations/'+file,'utf8')).replaceAll('--> statement-breakpoint','').replace(/^\s*--[^\n]*/gm,'')
     for(const statement of sql.split(/(?=^CREATE )/m))if(statement.trim())await db.prepare(statement.trim()).run()
   }
   await db.batch([
     db.prepare("INSERT INTO departments(id,name) VALUES(1,'Test')"),db.prepare("INSERT INTO locations(id,name) VALUES(1,'Test')"),
     db.prepare("INSERT INTO employees(id,number,email,name,departmentId,locationId) VALUES(1,'TEST','employee@example.invalid','Synthetic',1,1)"),
     db.prepare("INSERT INTO document_categories(id,name) VALUES(1,'Synthetic')")
   ])
   let failOnce=true
   const storage=new Proxy(bucket,{get(target,property){
     if(property==='put'&&failOnce)return async()=>{failOnce=false;throw Error('Synthetic storage failure')}
     const value=Reflect.get(target,property)
     return typeof value==='function'?value.bind(target):value
   }})
   const router=express.Router()
   router.use((_req,res,next)=>{res.locals.person={id:1};next()})
   router.use(documents(()=>db,()=>storage))
   const server=createApp(()=>{},router).listen(0,'127.0.0.1')
   try{
     await once(server,'listening')
     const address=server.address()
     if(!address||typeof address==='string')throw Error('No test listener')
     const headers={'content-type':'application/pdf','Idempotency-Key':crypto.randomUUID()}
     const upload=()=>fetch('http://127.0.0.1:'+address.port+'/api/v1/workforce/upload/1',{method:'POST',headers,body:'%PDF-1.4\nSynthetic\n%%EOF'})
     expect((await upload()).status).toBe(500)
     expect(await db.prepare('SELECT count(*) n FROM employee_documents').first('n')).toBe(0)
     expect(await db.prepare('SELECT finalized FROM document_uploads').first('finalized')).toBe(0)
     expect((await upload()).status).toBe(201)
     expect((await upload()).status).toBe(200)
     expect(await db.prepare('SELECT count(*) n FROM document_scan_jobs').first('n')).toBe(1)
   }finally{server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()))}
 }finally{await runtime.dispose()}
},30000)
