import { useEffect, useState } from 'react'
import { PageHeader, Panel, Facts, Feedback } from '@/components/common/panels'

type Connection = 'Checking' | 'Connected' | 'Unavailable'

function validHealth(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false
  const health = data as Record<string, unknown>
  return health.success === true && health.application === 'VeonIT Pulse'
    && health.framework === 'Express.js' && health.runtime === 'Cloudflare Workers'
    && health.version === '1.0.0' && health.message === 'VeonIT Pulse API is running'
    && typeof health.timestamp === 'string' && Number.isFinite(Date.parse(health.timestamp))
}

export function DevStatus() {
  const [connection, setConnection] = useState<Connection>('Checking')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort('timeout'), 10000)
    async function check() {
      try {
        const response = await fetch('/api/v1/health', { signal: controller.signal, cache: 'no-store' })
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')
          || !validHealth(await response.json())) throw new Error('Invalid health response')
        if (!controller.signal.aborted) setConnection('Connected')
      } catch {
        if (!controller.signal.aborted || controller.signal.reason === 'timeout') setConnection('Unavailable')
      } finally {
        clearTimeout(timeout)
      }
    }
    void check()
    return () => { clearTimeout(timeout); controller.abort() }
  }, [attempt])
  const rows: [string,string][] = [
    ['React frontend', 'Running'], ['Express backend', connection],
    ['Local Workers runtime', connection === 'Connected' ? 'Verified' : connection === 'Checking' ? 'Checking' : 'Unverified'],
    ['Database', 'Not Configured'],
  ]
  return <><PageHeader title="Development status" description="Local integration checks · Phase 1, Step 2"/><Panel title="Service health">
    <div aria-live="polite"><Facts rows={rows}/></div>
    {connection === 'Unavailable' && <Feedback error>The health endpoint could not be verified.</Feedback>}
    {connection === 'Checking' && <Feedback>Checking the local Worker…</Feedback>}
    <button className="retry" disabled={connection === 'Checking'} onClick={() => {
      setConnection('Checking')
      setAttempt(value => value + 1)
    }}>Check again</button></Panel><p className="status-link">Express.js · Cloudflare Workers · API v1</p></>
}