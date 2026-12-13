import {Router} from 'express'
import {z} from 'zod'
import { AppError } from '../middleware/errors.ts'
const employeeInput=z.strictObject({number:z.string().trim().min(1).max(32),name:z.string().trim().min(1).max(100),email:z.email().max(255).transform(s=>s.toLowerCase()),departmentId:z.number().int().positive(),locationId:z.number().int().positive(),management:z.boolean().default(false),managerId:z.number().int().positive()})
export function directory(database:()=>D1Database){
 const router=Router()
 router.get('/',async(req,res)=>{
 const query=z.strictObject({
   search:z.string().trim().max(100).default(''),
   page:z.coerce.number().int().min(1).max(10000).default(1),
   limit:z.coerce.number().int().min(1).max(500).default(500),
   sort:z.enum(['name','number']).default('name')
 }).safeParse(req.query)
 if(!query.success)throw new AppError(400,'VALIDATION_FAILED','Invalid directory filters')
 const {search,page,limit,sort}=query.data
 const rows=await database().prepare(`SELECT id,number,name,email,active,departmentId,locationId FROM employees
 WHERE instr(lower(name),lower(?)) OR instr(lower(number),lower(?)) OR instr(lower(email),lower(?)) OR ?=''
 ORDER BY ${sort} COLLATE NOCASE,id LIMIT ? OFFSET ?`).bind(search,search,search,search,limit+1,(page-1)*limit).all()
 res.json({success:true,data:rows.results.slice(0,limit),hasNext:rows.results.length>limit})
 })
 router.post('/',async(req,res)=>{
 const input=employeeInput.safeParse(req.body)
 if(!input.success)throw new AppError(400,'VALIDATION_FAILED','Invalid employee details')
 const e=input.data,db=database()
 if(!e.email.endsWith('@example.invalid') && !e.email.endsWith('@veonit.com'))throw new AppError(400,'VALIDATION_FAILED','Internal email required')
 try{
 await db.batch([
 db.prepare('INSERT INTO employees(number,name,email,departmentId,locationId,management) VALUES(?,?,?,?,?,?)').bind(e.number,e.name,e.email,e.departmentId,e.locationId,Number(e.management)),
 db.prepare("INSERT INTO reporting_lines(employee_id,manager_id) VALUES((SELECT id FROM employees WHERE number=?),(SELECT e.id FROM employees e JOIN role_grants r ON e.id=r.employeeId WHERE e.id=? AND e.active=1 AND r.role='rm'))").bind(e.number,e.managerId),
 db.prepare("INSERT INTO role_grants(employeeId,role) SELECT id,'employee' FROM employees WHERE number=?").bind(e.number),
 db.prepare("INSERT INTO invitations(employee_id) SELECT id FROM employees WHERE number=?").bind(e.number),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,'employee.created',id FROM employees WHERE number=?").bind(res.locals.person.id,e.number)
 ])
 }catch(error){if(error instanceof Error && /constraint/i.test(error.message))throw new AppError(400,'VALIDATION_FAILED','Check unique employee details and organization references');throw error}
 res.status(201).json({success:true,data:{number:e.number,invitation:'queued'}})
 })
 router.patch('/:id',async(req,res)=>{
 const parsed=z.strictObject({name:z.string().trim().min(1).max(100),previousName:z.string().max(100),active:z.boolean(),previousActive:z.boolean()}).safeParse(req.body)
 if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Invalid employee update')
 const v=parsed.data,target=Number(req.params.id),actor=res.locals.person.id,db=database()
 if(!Number.isSafeInteger(target)||(!v.active && target===actor))throw new AppError(400,'VALIDATION_FAILED','Invalid deactivation')
 const [r]=await db.batch([db.prepare(`UPDATE employees SET name=?,active=? WHERE id=? AND name=? AND active=?
 AND (?=1 OR (NOT EXISTS(SELECT 1 FROM assignments WHERE end IS NULL AND (managerId=? OR employeeId=?)) AND NOT EXISTS(SELECT 1 FROM reporting_lines l JOIN employees e ON e.id=l.employee_id WHERE l.manager_id=? AND e.active=1)))`).bind(v.name,Number(v.active),target,v.previousName,Number(v.previousActive),Number(v.active),target,target,target),
 db.prepare("INSERT INTO audit_events(actor_id,event,subject_id) SELECT ?,?,? WHERE changes()=1").bind(actor,v.active?'employee.updated':'employee.deactivated',target)])
 if(!r.meta.changes)throw new AppError(409,'CONFLICT','Resolve active assignments or reporting relationships and reload before retrying')
 res.json({success:true})
 })
 return router
}
