import { describe, it, expect } from 'vitest'
import { validateDidSyntax } from '../validate-did.js'

// A base58-valid 28-char address: excludes 0/O/I/l per the alphabet
// `[1-9A-HJ-NP-Za-km-z]` (matches bs58, used by the SDK itself).
const VALID_ADDRESS = '9xJ4mVzQ7bKtN2rLpW8cYsD3fGhU'

describe('validateDidSyntax', () => {
  it('accepts a well-formed testnet DID', () => {
    expect(validateDidSyntax(`did:solidus:testnet:${VALID_ADDRESS}`)).toBe(true)
  })

  it('accepts a well-formed mainnet DID (syntactically valid even though mainnet is not live)', () => {
    expect(validateDidSyntax(`did:solidus:mainnet:${VALID_ADDRESS}`)).toBe(true)
  })

  it('rejects did:solidus:stub:* — stub is a local dev-only DID space, never a public resolver target', () => {
    expect(validateDidSyntax(`did:solidus:stub:${VALID_ADDRESS}`)).toBe(false)
  })

  it('rejects a different DID method (did:key)', () => {
    expect(validateDidSyntax('did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH')).toBe(false)
  })

  it('rejects a 3-segment did:solidus DID (the exact docs/dids.mdx drift bug — no network segment)', () => {
    expect(validateDidSyntax(`did:solidus:${VALID_ADDRESS}`)).toBe(false)
  })

  it('rejects an empty address', () => {
    expect(validateDidSyntax('did:solidus:testnet:')).toBe(false)
  })

  it('rejects an address containing 0 (excluded from base58)', () => {
    expect(validateDidSyntax(`did:solidus:testnet:${VALID_ADDRESS.slice(0, -1)}0`)).toBe(false)
  })

  it('rejects an address containing uppercase O (excluded from base58)', () => {
    expect(validateDidSyntax(`did:solidus:testnet:${VALID_ADDRESS.slice(0, -1)}O`)).toBe(false)
  })

  it('rejects an address containing uppercase I (excluded from base58)', () => {
    expect(validateDidSyntax(`did:solidus:testnet:${VALID_ADDRESS.slice(0, -1)}I`)).toBe(false)
  })

  it('rejects an address containing lowercase l (excluded from base58)', () => {
    expect(validateDidSyntax(`did:solidus:testnet:${VALID_ADDRESS.slice(0, -1)}l`)).toBe(false)
  })

  // Length is bounded by the payload, not by taste: a 20-byte address encodes
  // to 20-28 base58 chars. SPEC v0.2.0 §4.1 is `20*28base58char`, and §4.3
  // makes over-28 a MUST reject. This regex allowed up to 40 until 2026-08-06.
  it('accepts a 28-char address — the ceiling for a 20-byte payload', () => {
    expect(VALID_ADDRESS).toHaveLength(28)
    expect(validateDidSyntax(`did:solidus:testnet:${VALID_ADDRESS}`)).toBe(true)
  })

  it('rejects a 29-char address — 20 bytes cannot encode that long', () => {
    expect(validateDidSyntax(`did:solidus:testnet:${VALID_ADDRESS}z`)).toBe(false)
  })

  it('rejects the 32-char shape the spec used to print as an example', () => {
    // did:solidus:testnet:5dXc8vN3kzGm7p6L9HsQrR2hYfBaT1Wj decoded to 23 bytes
    // and was published in SPEC v0.1.0 §4.3 until v0.2.0 removed it.
    expect(validateDidSyntax('did:solidus:testnet:5dXc8vN3kzGm7p6L9HsQrR2hYfBaT1Wj')).toBe(false)
  })

  it('accepts the shortest possible address (20 chars — an all-zero 20-byte payload)', () => {
    expect(validateDidSyntax(`did:solidus:testnet:${'1'.repeat(20)}`)).toBe(true)
  })

  it('rejects a 19-char address', () => {
    expect(validateDidSyntax(`did:solidus:testnet:${'1'.repeat(19)}`)).toBe(false)
  })
})
