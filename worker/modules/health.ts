import { Router } from 'express'
import { healthFields } from '../../shared/contracts.ts'
export const getHealth = () => ({...healthFields,timestamp:new Date().toISOString()})
export const apiRouter = Router().get('/health',(_req,res)=>{
 res.locals.route='health'
 res.json(getHealth())
})
