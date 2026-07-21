#!/usr/bin/env node
import { buildDepsFromEnv } from './deps.js'
import { buildServer } from './server.js'

async function main() {
  const deps = buildDepsFromEnv(process.env)
  const app = buildServer(deps)
  const port = Number(process.env['PORT'] ?? 8080)
  await app.listen({ port, host: '0.0.0.0' })
}

main().catch((err) => {
  console.error('solidus-universal-resolver-driver failed to start:', err)
  process.exit(1)
})
