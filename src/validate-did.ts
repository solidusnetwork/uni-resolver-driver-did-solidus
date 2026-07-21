/**
 * DID syntax validator — the ONLY place `invalidDid` is produced.
 * `@solidus-network/sdk`'s resolveWithMetadata() never detects malformed input; it
 * just calls the chain RPC with whatever string it's given, which comes
 * back `notFound` for garbage input. That's a different claim
 * ("no such DID") from `invalidDid` ("this isn't even a DID") — validate
 * BEFORE resolving, never after.
 *
 * Base58 alphabet excludes 0/O/I/l — the same alphabet `bs58` (used by the
 * SDK itself, chain/transaction.ts) implements. `addressFromPublicKey()`
 * base58-encodes a 20-byte BLAKE3-truncated hash, which typically encodes
 * to ~26–28 chars; the {20,40} range below is deliberately loose rather
 * than an exact, possibly-wrong count.
 *
 * `stub` is excluded by construction (only `testnet|mainnet` in the
 * alternation) — matches `ChainConfig['network']` exactly, so there's no
 * daylight between "what the regex allows" and "what the chain client can
 * actually build."
 */
const DID_SOLIDUS_RE = /^did:solidus:(testnet|mainnet):[1-9A-HJ-NP-Za-km-z]{20,40}$/

export function validateDidSyntax(did: string): boolean {
  return DID_SOLIDUS_RE.test(did)
}
