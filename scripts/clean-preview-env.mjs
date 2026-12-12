// Wrangler's built preview can read a generated local dotenv asset. Omit it from distributable builds.
import { rm } from 'node:fs/promises'
await rm(new URL('../dist/veonit_pulse/.dev.vars',import.meta.url),{force:true})
