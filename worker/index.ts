import { env } from 'cloudflare:workers'
import { httpServerHandler } from 'cloudflare:node'
import { workforce } from './modules/workforce.ts'
import { createApp } from './app.ts'

const server = createApp(console.info, workforce(() => env)).listen(0)
const address = server.address()
if (!address || typeof address === 'string') throw new Error('Worker listener unavailable')
if (import.meta.hot) import.meta.hot.dispose(() => { server.close() })
export default httpServerHandler({ port: address.port })
