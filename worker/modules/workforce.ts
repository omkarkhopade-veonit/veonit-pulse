import {directory} from './directory.ts'
import { Router } from 'express'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { drizzle } from 'drizzle-orm/d1'
import { and,eq } from 'drizzle-orm'
import { z } from 'zod'
import { employees,grants,departments } from '../db/schema.ts'
type Bindings={DB:D1Database;PULSE_FIXTURE_KEY?:string;ACCESS_ISSUER?:string;ACCESS_AUDIENCE?:string}
export function workforce(bindings:()=>Bindings){
 const router=Router()
 router.use(async(req,res,next)=>{
 const env=bindings()
 const token=req.get('Cf-Access-Jwt-Assertion')
 let email:string
 try{
 const fixture=req.headers.cookie?.split(';').map(part=>part.trim()).find(part=>part.startsWith('pulse_fixture='))?.slice(14)
 if(import.meta.env.DEV && req.hostname==='127.0.0.1' && env.PULSE_FIXTURE_KEY?.length===64 && fixture){
 const {payload}=await jwtVerify(fixture,new TextEncoder().encode(env.PULSE_FIXTURE_KEY),{issuer:'pulse-local-fixture',audience:'loopback',algorithms:['HS256'],requiredClaims:['exp']})
 email=z.enum(['admin@example.invalid','employee@example.invalid']).parse(payload.email)
 }else{
 if(!token||!env.ACCESS_ISSUER||!env.ACCESS_AUDIENCE)throw Error()
 const issuer=new URL(env.ACCESS_ISSUER)
 if(issuer.protocol!=='https:' || !issuer.hostname.endsWith('.cloudflareaccess.com') || issuer.origin!==env.ACCESS_ISSUER)throw Error()
 const keys=createRemoteJWKSet(new URL('/cdn-cgi/access/certs',issuer))
 const {payload}=await jwtVerify(token,keys,{issuer:issuer.origin,audience:env.ACCESS_AUDIENCE,algorithms:['RS256'],requiredClaims:['exp','iat','sub','email']})
 email=z.email().parse(payload.email).toLowerCase()
 }
 }catch{res.status(401).json({success:false,error:'Invalid identity',code:'UNAUTHORIZED',requestId:res.locals.requestId});return}
 const db=drizzle(env.DB)
 const person=await db.select().from(employees).where(and(eq(employees.email,email),eq(employees.active,true))).get()
 if(!person){res.status(403).json({success:false,error:'Access denied',code:'FORBIDDEN',requestId:res.locals.requestId});return}
 res.locals.person=person
 res.locals.admin=Boolean(await db.select().from(grants).where(and(eq(grants.employeeId,person.id),eq(grants.role,'admin'))).get())
 next()
 })
 router.get('/me',(_req,res)=>res.json({success:true,data:res.locals.person,workspace:res.locals.admin?'admin':'employee'}))
 router.use((_req,res,next)=>{if(res.locals.admin)return next();res.status(403).json({success:false,error:'Access denied',code:'FORBIDDEN',requestId:res.locals.requestId})})
 router.use('/employees',directory(()=>bindings().DB))
 router.get('/departments',async(_req,res)=>res.json({success:true,data:await drizzle(bindings().DB).select().from(departments).orderBy(departments.name)}))
 router.post('/departments',async(req,res)=>{
 const parsed=z.strictObject({name:z.string().trim().min(1).max(100)}).safeParse(req.body)
 if(!parsed.success){res.status(400).json({success:false,error:'Invalid department',code:'VALIDATION_FAILED',requestId:res.locals.requestId});return}
 const row=await drizzle(bindings().DB).insert(departments).values(parsed.data).onConflictDoNothing().returning().get()
 if(!row){res.status(409).json({success:false,error:'Department exists',code:'CONFLICT',requestId:res.locals.requestId});return}
 res.status(201).json({success:true,data:row})
 })
 return router
}
