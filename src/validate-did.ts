/**
 * DID syntax validator — the ONLY place `invalidDid` is produced.
 * `@solidus-network/sdk`'s resolveWithMetadata() never detects malformed input; it
 * just calls the chain RPC with whatever string it's given, which comes
 * back `notFound` for garbage input. That's a different claim
 * ("no such DID") from `invalidDid` ("this isn't even a DID") — validate
 * BEFORE resolving, never after.
 *
 * Base58 alphabet excludes 0/O/I/l — the same alphabet `bs58` (used by the
 * SDK itself, chain/transaction.ts) implements.
 *
 * Length is {20,28}, and that upper bound is exact rather than cautious.
 * `addressFromPublicKey()` base58-encodes a 20-byte BLAKE3-truncated hash;
 * 20 bytes cannot encode to more than 28 characters (all-0xFF is the
 * ceiling) nor fewer than 20 (all-zero, twenty leading '1's). This used to
 * be {20,40} — deliberately loose "rather than an exact, possibly-wrong
 * count" — but the count was computed and is now normative: SPEC v0.2.0
 * §4.1 states `identifier = 20*28base58char` and §4.3 makes an identifier
 * longer than 28 characters a MUST reject. A resolver looser than its own
 * registered method accepts DIDs that method can never mint.
 *
 * `stub` is excluded by construction (only `testnet|mainnet` in the
 * alternation) — matches `ChainConfig['network']` exactly, so there's no
 * daylight between "what the regex allows" and "what the chain client can
 * actually build."
 */
const DID_SOLIDUS_RE = /^did:solidus:(testnet|mainnet):[1-9A-HJ-NP-Za-km-z]{20,28}$/

export function validateDidSyntax(did: string): boolean {
  return DID_SOLIDUS_RE.test(did)
}
