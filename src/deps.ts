import { createSdk, type DIDResolutionResult } from '@solidus-network/sdk'

/**
 * The only SDK surface this driver ever calls: a single, read-only,
 * chain-mode resolution method. No signer key, no writes, no other
 * SolidusSDK member is reachable through this type — narrower than
 * `Pick<SolidusSDK, 'did'>` on purpose, so callers never have to guard
 * against `resolveWithMetadata` being the optional (chain-mode-only)
 * member it is on the full `SolidusSDK.did` interface. The one guard
 * that matters lives here, in `buildDepsFromEnv`, not scattered through
 * the mapper/handler.
 */
export interface Deps {
  sdk: {
    did: {
      resolveWithMetadata(did: string): Promise<DIDResolutionResult>
    }
  }
  /** Resolved chain RPC endpoint — exposed so the effective config is observable. */
  rpcUrl: string
}

/**
 * Must be defaulted HERE, not left to the SDK. `@solidus-network/sdk` falls back to
 * `http://127.0.0.1:9944` when no rpcUrl is given — a deployed Docker
 * container with `SOLIDUS_RPC_URL` unset would otherwise try to resolve
 * DIDs against its own loopback interface. See @solidus/mcp's deps.ts for
 * the same fix, applied there first.
 */
const DEFAULT_RPC_URL = 'https://rpc.solidus.network'

/**
 * Build {@link Deps} from environment variables. Always constructs a
 * `testnet` chain-mode SDK — no `SOLIDUS_SIGNER_KEY` needed, since
 * `resolveWithMetadata` is read-only (lazy-key fix, @solidus-network/sdk index.ts).
 */
export function buildDepsFromEnv(env: Record<string, string | undefined>): Deps {
  const rpcUrl = env['SOLIDUS_RPC_URL'] ?? DEFAULT_RPC_URL
  const sdk = createSdk({ mode: 'testnet', rpcUrl })

  const resolveWithMetadata = sdk.did.resolveWithMetadata
  if (!resolveWithMetadata) {
    // Structurally unreachable: resolveWithMetadata is only optional on
    // SolidusSDK.did because stub mode lacks it, and this driver always
    // constructs `mode: 'testnet'`. Guarded (not asserted) so a future SDK
    // refactor fails loudly here, not with a silent "undefined is not a
    // function" deep inside the resolve path.
    throw new Error(
      'SOLIDUS_SDK: resolveWithMetadata is not available on this SDK instance ' +
        '(expected chain mode, testnet/mainnet, to always provide it).',
    )
  }

  return {
    sdk: { did: { resolveWithMetadata: resolveWithMetadata.bind(sdk.did) } },
    rpcUrl,
  }
}
