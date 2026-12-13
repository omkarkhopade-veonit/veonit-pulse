import { z } from 'zod'
export const prefix = '/api/v1'
export const healthFields = {success:true, message:'VeonIT Pulse API is running', application:'VeonIT Pulse', version:'1.0.0', framework:'Express.js',runtime:'Cloudflare Workers'} as const
export const healthSchema = z.object({
 success:z.literal(true), message:z.literal(healthFields.message),application:z.literal(healthFields.application),version:z.literal(healthFields.version),framework:z.literal(healthFields.framework),runtime:z.literal(healthFields.runtime),timestamp:z.iso.datetime()
})
export const codes = z.enum(['NOT_FOUND','INVALID_JSON','BODY_TOO_LARGE','UNAUTHORIZED','FORBIDDEN','CONFLICT','UNSUPPORTED_ENCODING','VALIDATION_FAILED','INTERNAL_ERROR'])
export const errorSchema=z.object({success:z.literal(false),error:z.string(),code:codes,requestId:z.uuid()})
