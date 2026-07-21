import Fastify, { type FastifyInstance } from 'fastify'
import type { Deps } from './deps.js'
import { handleResolve } from './handler.js'
import { problem } from './map-resolution.js'

/**
 * Build the DIF Universal Resolver driver server: registers the single
 * `GET /1.0/identifiers/:did` route against the injected {@link Deps}. Pure
 * factory — no env reads. `index.ts` supplies `Deps` and starts listening.
 *
 * Fastify wiring itself is verify-by-run, not unit-tested — same reasoning
 * as `@solidus/mcp`'s server shell. `handleResolve` (Task 4) carries all the
 * tested logic; this only translates its pure result to Fastify's reply API
 * and adds one thing `handleResolve` deliberately doesn't cover: an
 * `internalError` (500) catch net around a thrown RPC/network failure —
 * the third HTTP-mapped error case from the Architecture section, not unit
 * tested because it's not part of Task 4's scope.
 */
export function buildServer(deps: Deps): FastifyInstance {
  const app = Fastify({ logger: true })

  app.get('/1.0/identifiers/:did', async (request, reply) => {
    const { did } = request.params as { did: string }
    const acceptHeader = request.headers['accept']
    const accept = Array.isArray(acceptHeader) ? acceptHeader[0] : acceptHeader

    try {
      const result = await handleResolve(deps, { did, ...(accept !== undefined ? { accept } : {}) })
      reply.code(result.httpStatus)
      for (const [key, value] of Object.entries(result.headers)) {
        reply.header(key, value)
      }
      // The body is still JSON regardless of the negotiated `Content-Type`
      // label (`application/did` / `application/did-resolution` are both
      // JSON payloads, per the DIF contract) — but Fastify's automatic
      // JSON serialization only applies to the default `application/json`
      // content type. Once a custom content-type header is set, Fastify
      // expects an already-serialized string/Buffer, or it throws
      // FST_ERR_REP_INVALID_PAYLOAD_TYPE. Serialize explicitly.
      return JSON.stringify(result.body)
    } catch (err) {
      request.log.error(err, 'resolve failed')
      reply.code(500)
      reply.header('content-type', 'application/did-resolution')
      return JSON.stringify({
        didDocument: null,
        didDocumentMetadata: {},
        didResolutionMetadata: { error: problem('internalError', 500) },
      })
    }
  })

  return app
}
