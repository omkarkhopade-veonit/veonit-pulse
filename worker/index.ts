import { env } from 'cloudflare:workers'
import { workforce } from './modules/workforce.ts'
import { httpServerHandler } from 'cloudflare:node'
import { createApp } from './app.ts'
const port=3000
createApp(console.info,workforce(()=>env)).listen(port)
export default httpServerHandler({port})
