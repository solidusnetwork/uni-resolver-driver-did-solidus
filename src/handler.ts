import type { Deps } from './deps.js'
import { validateDidSyntax } from './validate-did.js'
import { mapResolution, problem, type DifResolutionBody, type ProblemDetails } from './map-resolution.js'

export interface HandleResolveArgs {
  did: string
  /** The request's `Accept` header. Defaults to the full envelope representation when absent. */
  accept?: string
}

export interface HandleResolveResult {
  httpStatus: number
  headers: Record<string, string>
  body: unknown
}

/** DIF's two content-negotiation keys (verified against the live openapi.yaml — no `+json` suffix),
 *  plus `application/ld+json`, which `docs/driver-development.md` documents as a header a driver may
 *  receive. Everything else is `representationNotSupported`, honestly, not a TODO. */
const ACCEPTED_TYPES = ['application/did', 'application/did-resolution', 'application/ld+json']

/**
 * `GET /1.0/identifiers/{did}` request handler — pure function of
 * `(deps, args)`, same shape `@solidus/mcp`'s tool handlers use. No Fastify
 * types here; `server.ts` (Task 5) wires this to the real route and is
 * verify-by-run, not unit-tested, for the same reason the MCP server shell
 * wasn't.
 *
 * Validates BEFORE resolving: a malformed DID or an unsupported `Accept`
 * both return without ever calling `resolveWithMetadata` — the chain RPC is
 * never touched for input the driver can already reject locally.
 */
export async function handleResolve(
  deps: Pick<Deps, 'sdk'>,
  args: HandleResolveArgs,
): Promise<HandleResolveResult> {
  // `*/*` ("no preference" — curl's own default when no `-H Accept` is
  // passed) resolves like an absent header, not like an unsupported one.
  const accept = !args.accept || args.accept === '*/*' ? 'application/did-resolution' : args.accept

  if (!validateDidSyntax(args.did)) {
    return {
      httpStatus: 400,
      headers: { 'content-type': 'application/did-resolution' },
      body: emptyBody(problem('invalidDid', 400)),
    }
  }

  if (!ACCEPTED_TYPES.includes(accept)) {
    return {
      httpStatus: 406,
      headers: { 'content-type': 'application/did-resolution' },
      body: emptyBody(problem('representationNotSupported', 406)),
    }
  }

  const result = await deps.sdk.did.resolveWithMetadata(args.did)
  const { httpStatus, body } = mapResolution(result)
  const contentType = accept === 'application/did' ? 'application/did' : 'application/did-resolution'

  return {
    httpStatus,
    headers: { 'content-type': contentType },
    body: accept === 'application/did' ? body.didDocument : body,
  }
}

function emptyBody(error: ProblemDetails): DifResolutionBody {
  return { didDocument: null, didDocumentMetadata: {}, didResolutionMetadata: { error } }
}
