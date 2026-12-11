import { httpServerHandler } from 'cloudflare:node'
import { createApp } from './app.ts'
const port=3000
createApp().listen(port)
export default httpServerHandler({port})
