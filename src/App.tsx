import { useEffect, useState } from 'react'
import './App.css'

type Connection = 'Checking' | 'Connected' | 'Unavailable'

function validHealth(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false
  const health = data as Record<string, unknown>
  return health.success === true && health.application === 'VeonIT Pulse'
    && health.framework === 'Express.js' && health.runtime === 'Cloudflare Workers'
    && health.version === '1.0.0' && health.message === 'VeonIT Pulse API is running'
    && typeof health.timestamp === 'string' && Number.isFinite(Date.parse(health.timestamp))
}

export default function App() {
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
  const rows = [
    ['React frontend', 'Running'], ['Express backend', connection],
    ['Local Workers runtime', connection === 'Connected' ? 'Verified' : connection === 'Checking' ? 'Checking' : 'Unverified'],
    ['Database', 'Not Configured'],
  ]
  return <main>
    <header><span className="mark" aria-hidden="true">∿</span><strong>VeonIT Pulse</strong></header>
    <p className="phase">Phase 1 · Step 1</p>
    <h1>Development status</h1>
    <p className="subtitle">Internal Employee &amp; HR Management Portal</p>
    <section aria-labelledby="services"><h2 id="services">Service health</h2>
      <dl aria-live="polite">{rows.map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd data-state={value}>{value}</dd></div>)}</dl>
      <button disabled={connection === 'Checking'} onClick={() => {
        setConnection('Checking')
        setAttempt(value => value + 1)
      }}>Check again</button>
    </section>
    <footer>Express.js <span>·</span> Cloudflare Workers <span>·</span> API v1</footer>
  </main>
}
