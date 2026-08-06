# uni-resolver-driver-did-solidus

A [DIF Universal Resolver](https://github.com/decentralized-identity/universal-resolver) driver for the
**`did:solidus`** DID method.

`did:solidus` is registered in the [W3C DID Method Registry](https://www.w3.org/TR/did-extensions-methods/)
([spec](https://github.com/solidusnetwork/did-solidus-spec/blob/v0.2.0/SPEC.md)).

DID resolution is a **public read**: this driver needs no API key, no account, and no private key.

## Run

```bash
docker run --rm -p 8080:8080 ghcr.io/solidusnetwork/uni-resolver-driver-did-solidus:0.1.0
curl http://localhost:8080/1.0/identifiers/did:solidus:testnet:2FDp7gH5qyb66jjsXAbFQYwLygqQ
```

⚠ `0.1.0` is the only published image and it predates the identifier length bound below: it
accepts identifiers up to 40 characters, where SPEC v0.2.0 §4.1 caps them at 28. Source is at
`0.1.1`; run from source (`npm install && npm test && npm run build && npm start`) if you need the
stricter check today.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `SOLIDUS_RPC_URL` | `https://rpc.solidus.network` | Chain RPC endpoint |
| `PORT` | `8080` | Listen port |

## DID syntax

```
did:solidus:{network}:{base58-address}
```

`network` is `testnet` or `mainnet`. The address is base58 (no `0`, `O`, `I`, `l`).

> **Note:** some older Solidus documentation shows a three-segment form,
> `did:solidus:<address>`. That form is **not valid** and this driver rejects it with `invalidDid`.

## Responses

Implements [W3C DID Resolution](https://www.w3.org/TR/did-resolution/) as DIF's
[`openapi.yaml`](https://github.com/decentralized-identity/universal-resolver/blob/main/openapi/openapi.yaml)
specifies:

| Status | When |
|---|---|
| `200` | Resolved |
| `400` | `invalidDid` — malformed DID |
| `404` | `notFound` — well-formed, not registered |
| `406` | `representationNotSupported` — unsupported `Accept` |
| `410` | Deactivated (document still returned) |
| `500` | `internalError` |

Errors are [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem-details objects in
`didResolutionMetadata.error`. Content negotiation supports `application/did` (bare document) and
`application/did-resolution` (full envelope).

## Develop

```bash
npm install && npm test && npm run build && npm start
```

## License

Apache-2.0
