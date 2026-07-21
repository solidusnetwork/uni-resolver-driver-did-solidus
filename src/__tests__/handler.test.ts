import { describe, it, expect, vi } from 'vitest'
import type { DIDResolutionResult } from '@solidus-network/sdk'
import { handleResolve } from '../handler.js'

const VALID_DID = 'did:solidus:testnet:9xJ4mVzQ7bKtN2rLpW8cYsD3fGhU'

const DOC = {
  '@context': ['https://www.w3.org/ns/did/v1'],
  id: VALID_DID,
  controller: VALID_DID,
  verificationMethod: [],
  authentication: [],
  assertionMethod: [],
  created: '2026-01-01T00:00:00.000Z',
  updated: '2026-01-01T00:00:00.000Z',
}

const RESOLVED_RESULT: DIDResolutionResult = {
  didDocument: DOC,
  didDocumentMetadata: { deactivated: false, created: DOC.created, updated: DOC.updated },
  didResolutionMetadata: { contentType: 'application/did+json' },
}

function depsWith(resolveWithMetadata: ReturnType<typeof vi.fn>) {
  return { sdk: { did: { resolveWithMetadata } } }
}

describe('handleResolve', () => {
  it('malformed DID -> 400 + invalidDid problem object; resolveWithMetadata never called', async () => {
    const resolveWithMetadata = vi.fn(async () => RESOLVED_RESULT)
    const deps = depsWith(resolveWithMetadata)

    const result = await handleResolve(deps, { did: 'not-a-did' })

    expect(result.httpStatus).toBe(400)
    expect(result.body).toMatchObject({
      didResolutionMetadata: { error: { type: 'about:blank', title: 'invalidDid', status: 400 } },
    })
    expect(resolveWithMetadata).not.toHaveBeenCalled()
  })

  it('unsupported Accept -> 406 + representationNotSupported; resolveWithMetadata never called', async () => {
    const resolveWithMetadata = vi.fn(async () => RESOLVED_RESULT)
    const deps = depsWith(resolveWithMetadata)

    const result = await handleResolve(deps, { did: VALID_DID, accept: 'application/did+cbor' })

    expect(result.httpStatus).toBe(406)
    expect(result.body).toMatchObject({
      didResolutionMetadata: { error: { type: 'about:blank', title: 'representationNotSupported', status: 406 } },
    })
    expect(resolveWithMetadata).not.toHaveBeenCalled()
  })

  // Regression: `curl <url>` with no explicit `-H Accept` sends `Accept: */*`
  // (curl's own default), NOT an absent header. A bare-curl acceptance test
  // against this driver must succeed, not 406 — `*/*` means "no preference",
  // so it must resolve to the same default-envelope behavior as no Accept
  // header at all, not fall through to representationNotSupported.
  it("Accept: '*/*' (curl's own default) resolves like an absent Accept -> 200, full envelope", async () => {
    const resolveWithMetadata = vi.fn(async () => RESOLVED_RESULT)
    const deps = depsWith(resolveWithMetadata)

    const result = await handleResolve(deps, { did: VALID_DID, accept: '*/*' })

    expect(result.httpStatus).toBe(200)
    expect(result.headers['content-type']).toBe('application/did-resolution')
    expect(result.body).toMatchObject({ didDocument: DOC })
  })

  it("Accept: application/did on a resolved doc -> 200, Content-Type: application/did, body IS the bare didDocument", async () => {
    const resolveWithMetadata = vi.fn(async () => RESOLVED_RESULT)
    const deps = depsWith(resolveWithMetadata)

    const result = await handleResolve(deps, { did: VALID_DID, accept: 'application/did' })

    expect(result.httpStatus).toBe(200)
    expect(result.headers['content-type']).toBe('application/did')
    expect(result.body).toEqual(DOC)
    expect(resolveWithMetadata).toHaveBeenCalledWith(VALID_DID)
  })

  it('Accept: application/did-resolution -> 200, Content-Type: application/did-resolution, body is the full envelope', async () => {
    const resolveWithMetadata = vi.fn(async () => RESOLVED_RESULT)
    const deps = depsWith(resolveWithMetadata)

    const result = await handleResolve(deps, { did: VALID_DID, accept: 'application/did-resolution' })

    expect(result.httpStatus).toBe(200)
    expect(result.headers['content-type']).toBe('application/did-resolution')
    expect(result.body).toMatchObject({ didDocument: DOC })
    expect((result.body as { didResolutionMetadata: unknown }).didResolutionMetadata).toBeDefined()
  })
})
