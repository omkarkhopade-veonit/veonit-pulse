import type {Response} from 'express'

// D1 executes a batch as one transaction. A trigger sees only this request's
// context. A failed write rolls back the context as well as the business rows.
export async function auditedBatch(db:D1Database,res:Response,ref:string|null,statements:D1PreparedStatement[]){
 const result=await db.batch<Record<string,unknown>>([
   db.prepare('INSERT INTO audit_request_context(singleton,actor,request_id,resource_ref) VALUES(1,?,?,?)')
     .bind(res.locals.person.id,res.locals.requestId,ref),
   ...statements,
   db.prepare('DELETE FROM audit_request_context WHERE singleton=1')
 ])
 return result.slice(1,-1)
}
export async function auditedWrite(db:D1Database,res:Response,ref:string|null,statement:D1PreparedStatement){
 const [result]=await auditedBatch(db,res,ref,[statement])
 return result
}
