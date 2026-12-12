import express, {type Router} from 'express'
import { prefix } from '../shared/contracts.ts'
import { apiRouter } from './modules/health.ts'
import { AppError, handleError } from './middleware/errors.ts'
export const config={bodyLimit:'16kb',environment:'local'} as const
export function createApp(log:(line:string)=>void=console.info, protectedRoutes?:Router) {
 const app=express()
 app.disable('x-powered-by')
 app.use((req,res,next)=>{
 const started=Date.now()
 const requestId=crypto.randomUUID()
 res.locals.requestId=requestId
 res.set({'X-Request-ID':requestId,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'})
 res.on('finish',()=>log(JSON.stringify({requestId,method:req.method,route:res.locals.route??'unknown',status:res.statusCode,durationMs:Date.now()-started,environment:config.environment,errorCode:res.locals.errorCode})))
 next()
 })
 app.use('/api',express.json({limit:config.bodyLimit}))
 app.use(prefix,apiRouter)
 if(protectedRoutes)app.use(prefix+"/workforce",protectedRoutes)
 app.use((_req,_res,next)=>next(new AppError(404,'NOT_FOUND','Route not found')))
 app.use(handleError)
 return app
}
