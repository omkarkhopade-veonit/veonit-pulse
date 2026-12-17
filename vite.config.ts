import { fileURLToPath, URL } from 'node:url'
import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({mode})=>({
  plugins: [react(), tailwindcss(), cloudflare({persistState:mode==='demo'?{path:'.wrangler/pulse-demo'}:mode==='lifecycle'?{path:'.wrangler/pulse-lifecycle'}:true})],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}))
