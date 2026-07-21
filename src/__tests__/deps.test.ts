import { describe, it, expect } from 'vitest'
import { buildDepsFromEnv } from '../deps.js'

describe('buildDepsFromEnv', () => {
  // Regression: @solidus-network/sdk's own createSdk() falls back to
  // http://127.0.0.1:9944 when no rpcUrl is given. This driver must never
  // lean on that fallback — a deployed Docker container with SOLIDUS_RPC_URL
  // unset must still point at the public testnet RPC, not its own loopback.
  it('defaults the RPC url to the public testnet endpoint when SOLIDUS_RPC_URL is unset', () => {
    const deps = buildDepsFromEnv({})

    expect(deps.rpcUrl).toBe('https://rpc.solidus.network')
    expect(deps.rpcUrl).not.toMatch(/127\.0\.0\.1|localhost/)
  })

  it('honours an explicit SOLIDUS_RPC_URL override', () => {
    const deps = buildDepsFromEnv({ SOLIDUS_RPC_URL: 'http://127.0.0.1:9944' })

    expect(deps.rpcUrl).toBe('http://127.0.0.1:9944')
  })

  it('constructs a deps.sdk with a callable resolveWithMetadata (chain-mode SDK, no signer key)', () => {
    const deps = buildDepsFromEnv({})

    expect(typeof deps.sdk.did.resolveWithMetadata).toBe('function')
  })
})
