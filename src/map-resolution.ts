import type { DIDDocument } from '@solidus-network/sdk'
import type { DIDResolutionResult } from '@solidus-network/sdk'

/** RFC 9457 problem-details title — the four cases this driver ever emits. */
export type ProblemTitle = 'notFound' | 'invalidDid' | 'representationNotSupported' | 'internalError'

/** RFC 9457 (Problem Details for HTTP APIs) object shape DIF's openapi.yaml requires
 *  for `didResolutionMetadata.error` — an OBJECT, never the SDK's bare string. */
export interface ProblemDetails {
  type: string
  title: ProblemTitle
  status: number
}

/** `about:blank` is RFC 9457's own default `type` URI for untyped problems. */
export function problem(title: ProblemTitle, status: number): ProblemDetails {
  return { type: 'about:blank', title, status }
}

/** DIF-shaped resolution envelope this driver returns — distinct from the SDK's
 *  own `DIDResolutionResult` because `didResolutionMetadata.error` is a wrapped
 *  RFC 9457 object here, not the SDK's bare `'notFound' | 'invalidDid'` string. */
export interface DifResolutionBody {
  didDocument: DIDDocument | null
  didDocumentMetadata: DIDResolutionResult['didDocumentMetadata']
  didResolutionMetadata: {
    error?: ProblemDetails
  }
}

export interface HttpResolution {
  httpStatus: 200 | 404 | 410
  body: DifResolutionBody
}

/**
 * Maps the SDK's resolveWithMetadata() result to the DIF Universal Resolver
 * HTTP contract (verified against the live openapi.yaml, see ⚑ ADDITIONAL DIF
 * GROUNDING in this plan):
 *   - notFound              -> 404, error wrapped as an RFC 9457 object
 *   - deactivated            -> 410, document still present, NO error object
 *     (deactivated is a distinct success case per the DIF spec, not an error)
 *   - resolved/active        -> 200, document passed through verbatim
 */
export function mapResolution(result: DIDResolutionResult): HttpResolution {
  if (result.didResolutionMetadata.error === 'notFound') {
    return {
      httpStatus: 404,
      body: {
        didDocument: result.didDocument,
        didDocumentMetadata: result.didDocumentMetadata,
        didResolutionMetadata: { error: problem('notFound', 404) },
      },
    }
  }

  if (result.didDocumentMetadata.deactivated) {
    return {
      httpStatus: 410,
      body: {
        didDocument: result.didDocument,
        didDocumentMetadata: result.didDocumentMetadata,
        didResolutionMetadata: {},
      },
    }
  }

  return {
    httpStatus: 200,
    body: {
      didDocument: result.didDocument,
      didDocumentMetadata: result.didDocumentMetadata,
      didResolutionMetadata: {},
    },
  }
}
