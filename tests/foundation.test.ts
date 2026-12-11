import { defaultWorkspace } from '../shared/workspace'
import { describe,it,expect } from 'vitest'
import { z } from 'zod'
import express from 'express'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { createApp } from '../worker/app'
import { handleError,validate } from '../worker/middleware/errors'
import { getHealth } from '../worker/modules/health'
import { healthSchema,errorSchema } from '../shared/contracts'
import { fixtures,pendingTasks } from '../src/features/employee/tasks'
import { allocation,headcount,summarizeWorkforce } from '../src/mocks/dashboard-data'
describe('preview contracts',()=>{
 it('routes internal capabilities independently of workforce classification',()=>{expect(defaultWorkspace([])).toBe('/login');expect(defaultWorkspace(['Employee','Reporting Manager'])).toBe('/employee/dashboard');expect(defaultWorkspace(['Admin'])).toBe('/admin/dashboard')})
 it('checks the exact health shape',()=>{expect(healthSchema.safeParse(getHealth()).success).toBe(true);expect(healthSchema.safeParse({...getHealth(),timestamp:'invalid'}).success).toBe(false)})
 it('reconciles independent management and bench populations',()=>{expect(headcount).toBe(240);expect(allocation.map(g=>g.value/headcount*100)).toEqual([65,25,5,5])})
 it.each([['internal',3],['clear',0],['billable',1],['management',0]] as const)('%s actionable task count',(key,count)=>expect(pendingTasks(fixtures[key])).toHaveLength(count))
 it('rejects partial responses and malformed error envelopes',()=>{expect(healthSchema.safeParse({timestamp:new Date().toISOString()}).success).toBe(false);expect(errorSchema.safeParse({success:false,error:'Missing route'}).success).toBe(false)})
 it('handles an empty workforce and zero totals',()=>{expect(summarizeWorkforce([]).headcount).toBe(0);expect(summarizeWorkforce([{label:'Management',value:0,tone:'management'}]).allocation[0].percent).toBe(0)})
 it('distinguishes returned documents from verified ones',()=>{expect(pendingTasks({...fixtures.clear,document:'returned'})[0].module).toBe('documents');expect(pendingTasks({...fixtures.clear,document:'verified'})).toEqual([])})
 it('does not require an optional timesheet',()=>expect(pendingTasks({...fixtures.billable,timesheet:'due'})).toEqual([]))
})
async function local(app:express.Express,check:(base:string)=>Promise<void>){
 const server=app.listen(0,'127.0.0.1');await once(server,'listening')
 try{await check('http://127.0.0.1:'+(server.address() as AddressInfo).port)}finally{server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()))}
}
describe('HTTP integration',()=>{
 it('generates correlated private logs',async()=>{const lines:string[]=[];await local(createApp(line=>lines.push(line)),async base=>{
 const res=await fetch(base+'/api/private-secret?q=private-secret',{headers:{'X-Request-ID':'private-secret',authorization:'private-secret'}})
 expect(res.status).toBe(404);expect(res.headers.get('x-content-type-options')).toBe('nosniff')
 const body=errorSchema.parse(await res.json());expect(body.requestId).toBe(res.headers.get('x-request-id'));expect(lines.join('')).toContain(body.requestId);expect(lines.join('')).not.toContain('private-secret')
 })})
 it('validates body, params and query without mutating request',async()=>{
 const app=express();app.use(express.json());app.post('/:id',validate(z.object({body:z.object({name:z.string()}),params:z.object({id:z.coerce.number()}),query:z.object({n:z.coerce.number()})})),(_req,res)=>res.json(res.locals.validated));app.use(handleError)
 await local(app,async base=>{const post=(id:string)=>fetch(base+'/'+id+'?n=3',{method:'POST',headers:{'content-type':'application/json'},body:'{"name":"sample"}'})
 expect(await (await post('7')).json()).toEqual({params:{id:7},query:{n:3},body:{name:'sample'}});expect((await post('bad')).status).toBe(400)})
 })
 it('sanitizes unexpected exceptions',async()=>{const app=express();app.get('/',()=>{throw Error('private-secret')});app.use(handleError);await local(app,async base=>{const r=await fetch(base);expect(r.status).toBe(500);expect(await r.text()).not.toContain('private-secret')})})
})
