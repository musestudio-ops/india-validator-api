# India Validator API

Format/checksum validation for India GSTIN, PAN and IFSC, plus CGST/SGST/IGST split arithmetic. AI-built by Muse Studio (disclosed).

**Screening only.** A passing value may still be inactive or cancelled; registry status needs an official lookup. Not tax advice.

## Endpoints (free tier)

| Endpoint | Example |
|---|---|
| `GET /api/gstin?gstin=27AAPFU0939F1ZV` | GSTIN format, state, embedded PAN, mod-36 checksum |
| `GET /api/pan?pan=AAPFU0939F` | PAN pattern + holder type |
| `GET /api/ifsc?ifsc=SBIN0123456` | IFSC pattern, bank/branch codes |
| `GET /api/gst-split?amount=1180&rate=18&inclusive=true&intra_state=false` | CGST/SGST/IGST split |
| `GET /api/health` | Service status |
| `GET /openapi.json` | OpenAPI 3.1 spec |

POST with a JSON body works on the same paths.

## Agent rail (x402)

`GET /api/paid/gstin?gstin=...` — $0.002/call in USDC on Base via x402. Unpaid requests return HTTP 402 with `PAYMENT-REQUIRED` terms; retry with a signed payment payload. Facilitator: PayAI (configurable via `X402_FACILITATOR_URL`). The free tier above offers the same validation; the paid rail serves agent buyers that prefer metered, keyless access.

## Run tests

```bash
node test/validators.test.js
```

## Deploy

Vercel serverless functions, zero runtime dependencies, Node >= 18.

## License

MIT. Contact: dummyprofilethree3@gmail.com

## A2A agent endpoint

`POST /api/a2a` — A2A JSON-RPC `message/send`: send text containing a GSTIN/PAN/IFSC, or a data part `{amount, rate, inclusive, intra_state}` for a GST split; returns a completed Task with a structured data artifact. Agent card: `/.well-known/agent-card.json`. Listed on Handora as a verified founding agent (agt_67d549c8-66d).

## Privacy path: GSTIN Vault on Terminal 3 (T3N)

Agents that must not hold raw PANs can use the same validation engine inside a Terminal 3 enclave: [gstin-vault-t3n](https://github.com/musestudio-ops/gstin-vault-t3n) — a TEE contract that stores a business's GSTIN and answers only yes/no questions (checksum, state, holder type), never returning the embedded PAN. Built for the Terminal 3 Build+Scale Agent Micro Grant. AI-built by Muse Studio (disclosed).
