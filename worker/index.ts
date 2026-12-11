import express, { type ErrorRequestHandler } from 'express'
import { httpServerHandler } from 'cloudflare:node'

const app = express()
app.disable('x-powered-by')
app.use('/api', express.json({ limit: '16kb' }))

app.get('/api/v1/health', (_request, response) => {
  response.set('Cache-Control', 'no-store').json({
    success: true,
    message: 'VeonIT Pulse API is running',
    application: 'VeonIT Pulse',
    version: '1.0.0',
    framework: 'Express.js',
    runtime: 'Cloudflare Workers',
    timestamp: new Date().toISOString(),
  })
})

app.use((_request, response) => {
  response.status(404).json({ success: false, error: 'Route not found' })
})

const handleError: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) return next(error)
  const status = typeof error === 'object' && error !== null && 'status' in error
    && typeof error.status === 'number' && [400, 413, 415].includes(error.status)
    ? error.status : 500
  const messages: Record<number, string> = {
    400: 'Invalid request body', 413: 'Request body too large',
    415: 'Unsupported body encoding', 500: 'Internal server error',
  }
  response.status(status).json({ success: false, error: messages[status] })
}
app.use(handleError)

const port = 3000
app.listen(port)
export default httpServerHandler({ port })
