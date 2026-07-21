import { describe, it, expect } from 'vitest'
import type { DIDResolutionResult } from '@solidus-network/sdk'
import { mapResolution, problem } from '../map-resolution.js'

const DOC = {
  '@context': ['https://www.w3.org/ns/did/v1'],
  id: 'did:solidus:testnet:9xJ4mVzQ7bKtN2rLpW8cYsD3fGhU',
  controller: 'did:solidus:testnet:9xJ4mVzQ7bKtN2rLpW8cYsD3fGhU',
  verificationMethod: [],
  authentication: [],
  assertionMethod: [],
  created: '2026-01-01T00:00:00.000Z',
  updated: '2026-01-01T00:00:00.000Z',
}

describe('problem', () => {
  it('builds an RFC 9457 problem-details object with the default about:blank type', () => {
    expect(problem('notFound', 404)).toEqual({ type: 'about:blank', title: 'notFound', status: 404 })
  })
})

describe('mapResolution', () => {
  it('notFound: SDK bare-string error -> 404, didResolutionMetadata.error is an RFC 9457 OBJECT, not a string', () => {
    const result: DIDResolutionResult = {
      didDocument: null,
      didDocumentMetadata: {},
      didResolutionMetadata: { contentType: 'application/did+json', error: 'notFound' },
    }

    const { httpStatus, body } = mapResolution(result)

    expect(httpStatus).toBe(404)
    expect(body.didResolutionMetadata.error).toEqual({ type: 'about:blank', title: 'notFound', status: 404 })
    expect(typeof body.didResolutionMetadata.error).not.toBe('string')
  })

  it('deactivated: 410, NO error object, document still present', () => {
    const result: DIDResolutionResult = {
      didDocument: DOC,
      didDocumentMetadata: { deactivated: true, created: DOC.created, updated: DOC.updated },
      didResolutionMetadata: { contentType: 'application/did+json' },
    }

    const { httpStatus, body } = mapResolution(result)

    expect(httpStatus).toBe(410)
    expect(body.didResolutionMetadata.error).toBeUndefined()
    expect(body.didDocument).toEqual(DOC)
  })

  it('active: 200, document passed through verbatim', () => {
    const result: DIDResolutionResult = {
      didDocument: DOC,
      didDocumentMetadata: { deactivated: false, created: DOC.created, updated: DOC.updated },
      didResolutionMetadata: { contentType: 'application/did+json' },
    }

    const { httpStatus, body } = mapResolution(result)

    expect(httpStatus).toBe(200)
    expect(body.didDocument).toEqual(DOC)
    expect(body.didResolutionMetadata.error).toBeUndefined()
  })
})
