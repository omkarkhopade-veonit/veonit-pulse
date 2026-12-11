import { prefix, healthSchema, errorSchema } from '../../shared/contracts'
export class ApiError extends Error {
 readonly status:number
 readonly requestId:string|null
 readonly code:string
 constructor(status:number,requestId:string|null,code:string){super('API request failed');this.status=status;this.requestId=requestId;this.code=code}
}
export async function fetchHealth(signal:AbortSignal){
 const response=await fetch(prefix+'/health',{signal,cache:'no-store'})
 const id=response.headers.get('X-Request-ID')
 if(!response.headers.get('content-type')?.includes('application/json'))throw new ApiError(response.status,id,'INVALID_RESPONSE')
 const body:unknown=await response.json()
 if(!response.ok)throw new ApiError(response.status,id,errorSchema.safeParse(body).data?.code??'HTTP_ERROR')
 return healthSchema.parse(body)
}
