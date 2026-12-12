import {Router} from 'express'
import {z} from 'zod'
import { AppError } from '../middleware/errors.ts'
const employeeInput=z.strictObject({number:z.string().trim().min(1).max(32),name:z.string().trim().min(1).max(100),email:z.email().max(255).transform(s=>s.toLowerCase()),departmentId:z.number().int().positive(),locationId:z.number().int().positive(),managerId:z.number().int().positive()})
export function directory(database:()=>D1Database){
 const router=Router()
 router.get('/',async(_req,res)=>res.json({success:true,data:(await database().prepare('SELECT number,name,email,active FROM employees ORDER BY name,id LIMIT 500').all()).results}))
 router.post('/',async(req,res)=>{
 const input=employeeInput.safeParse(req.body)
 if(!input.success)throw new AppError(400,'VALIDATION_FAILED','Invalid employee details')
 const e=input.data,db=database()
 if(!e.email.endsWith('@example.invalid') && !e.email.endsWith('@veonit.com'))throw new AppError(400,'VALIDATION_FAILED','Internal email required')
 try{
 await db.batch([
 db.prepare('INSERT INTO employees(number,name,email,departmentId,locationId) VALUES(?,?,?,?,?)').bind(e.number,e.name,e.email,e.departmentId,e.locationId),
 db.prepare("INSERT INTO reporting_lines(employee_id,manager_id) VALUES((SELECT id FROM employees WHERE number=?),(SELECT e.id FROM employees e JOIN role_grants r ON e.id=r.employeeId WHERE e.id=? AND e.active=1 AND r.role='rm'))").bind(e.number,e.managerId),
 db.prepare("INSERT INTO role_grants(employeeId,role) SELECT id,'employee' FROM employees WHERE number=?").bind(e.number),
 db.prepare("INSERT INTO invitations(employee_id) SELECT id FROM employees WHERE number=?").bind(e.number),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'employee.created',id FROM employees WHERE number=?").bind(res.locals.person.id,e.number)
 ])
 }catch(error){if(error instanceof Error && /constraint/i.test(error.message))throw new AppError(400,'VALIDATION_FAILED','Check unique employee details and organization references');throw error}
 res.status(201).json({success:true,data:{number:e.number,invitation:'queued'}})
 })
 return router
}
