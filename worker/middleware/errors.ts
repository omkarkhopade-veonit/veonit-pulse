import type { ErrorRequestHandler, RequestHandler } from 'express'
import type { z } from 'zod'
import type { codes } from '../../shared/contracts.ts'
export class AppError extends Error {
 readonly status:number
 readonly code:z.infer<typeof codes>
 constructor(status:number, code:z.infer<typeof codes>, message:string){super(message);this.status=status;this.code=code}
}
export function validate(schema:z.ZodType):RequestHandler {
 return (req,res,next)=>{
 const parsed=schema.safeParse({body:req.body,params:req.params,query:req.query})
 if(!parsed.success) return next(new AppError(400,'VALIDATION_FAILED','Invalid request data'))
 res.locals.validated=parsed.data
 next()
 }
}
export const handleError:ErrorRequestHandler=(cause:unknown,_req,res,next)=>{
 if(res.headersSent)return next(cause)
 const status=typeof cause==='object' && cause!==null && 'status' in cause ? cause.status : undefined
 const error=cause instanceof AppError?cause:status===400?new AppError(400,'INVALID_JSON','Invalid request body'):status===413?new AppError(413,'BODY_TOO_LARGE','Request body too large'):status===415?new AppError(415,'UNSUPPORTED_ENCODING','Unsupported body encoding'):new AppError(500,'INTERNAL_ERROR','Internal server error')
 res.locals.errorCode=error.code
 res.status(error.status).json({success:false,error:error.message,code:error.code,requestId:res.locals.requestId})
}
