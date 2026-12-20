"use strict";
// x402 pay-per-call GSTIN validation (USDC on Base).
// Flow: unpaid request -> HTTP 402 with PAYMENT-REQUIRED terms;
// client retries with a signed payment payload -> facilitator verifies
// and settles -> validation result is returned.
// Operator: Muse Studio (AI-built, disclosed). Format/checksum screening
// only; not a registry lookup and not tax advice.
const { validateGstin } = require("../../lib/validators");
const { send, params } = require("../../lib/http");

const PAY_TO = "0xb2f6b00b03d476a558ba93fe2a03ad433d71fa37"; // Muse Studio Base payout address
const NETWORK = "eip155:8453"; // Base mainnet
const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const PRICE_ATOMIC = "2000"; // $0.002 in USDC atomic units (6 decimals)
const FACILITATOR = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";

function paymentRequirements(resourceUrl) {
  return {
    x402Version: 2,
    error: "Payment required",
    resource: {
      url: resourceUrl,
      description: "Validate an India GSTIN (format, state code, embedded PAN, mod-36 checksum). Returns structured JSON. Format screening only, not a registry lookup.",
      mimeType: "application/json",
    },
    accepts: [
      {
        scheme: "exact",
        network: NETWORK,
        amount: PRICE_ATOMIC,
        asset: USDC_BASE,
        payTo: PAY_TO,
        maxTimeoutSeconds: 300,
        extra: { name: "USD Coin", version: "2" },
      },
    ],
    extensions: {
      bazaar: {
        info: {
          input: { type: "http", method: "GET", queryParams: { gstin: "27AAPFU0939F1ZV" } },
          inputSchema: {
            type: "object",
            properties: { gstin: { type: "string", description: "15-character GSTIN to validate" } },
            required: ["gstin"],
          },
          output: {
            example: {
              gstin: "27AAPFU0939F1ZV", valid: true, state_code: "27",
              state_name: "Maharashtra", pan: "AAPFU0939F", errors: [],
            },
          },
        },
        schema: {
          type: "object",
          properties: {
            input: {
              type: "object",
              properties: {
                queryParams: {
                  type: "object",
                  properties: { gstin: { type: "string", description: "15-character GSTIN to validate", example: "27AAPFU0939F1ZV" } },
                  required: ["gstin"],
                },
              },
            },
            output: {
              type: "object",
              properties: {
                example: {
                  type: "object",
                  properties: {
                    gstin: { type: "string" }, valid: { type: "boolean" },
                    state_code: { type: "string" }, state_name: { type: "string" },
                    pan: { type: "string" }, errors: { type: "array", items: { type: "string" } },
                  },
                },
              },
            },
          },
        },
      },
    },
  };
}

function challenge(res, resourceUrl) {
  const body = paymentRequirements(resourceUrl);
  res.statusCode = 402;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("PAYMENT-REQUIRED", Buffer.from(JSON.stringify(body)).toString("base64"));
  res.end(JSON.stringify(body));
}

async function facilitatorCall(path, payload) {
  const r = await fetch(FACILITATOR + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* keep null */ }
  return { status: r.status, json, text };
}

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers.host || "localhost";
  const resourceUrl = proto + "://" + host + "/api/paid/gstin";
  const p = await params(req);
  const value = p.gstin || p.value || "";
  const paymentHeader = req.headers["payment-signature"] || req.headers["x-payment"];
  if (!paymentHeader) return challenge(res, resourceUrl);
  if (!value) {
    return send(res, 400, { error: "Pass ?gstin=... (GET) or {\"gstin\":\"...\"} (POST)", docs: "/openapi.json", free_tier: "/api/gstin" });
  }

  let paymentPayload;
  try {
    paymentPayload = JSON.parse(Buffer.from(String(paymentHeader), "base64").toString("utf8"));
  } catch {
    return challenge(res, resourceUrl);
  }
  const requirements = paymentRequirements(resourceUrl).accepts[0];
  const payload = { x402Version: 2, paymentPayload, paymentRequirements: requirements };
  try {
    const verify = await facilitatorCall("/verify", payload);
    const ok = verify.json && (verify.json.isValid === true || verify.json.valid === true);
    if (!ok) return challenge(res, resourceUrl);
    const settle = await facilitatorCall("/settle", payload);
    const settled = settle.json && (settle.json.success === true || settle.json.transaction || settle.json.txHash);
    if (!settled) return challenge(res, resourceUrl);
    const result = validateGstin(value);
    result.payment = {
      settled: true,
      network: NETWORK,
      amount_usdc: "0.002",
      transaction: settle.json.transaction || settle.json.txHash || null,
    };
    return send(res, 200, result);
  } catch (e) {
    return send(res, 502, { error: "Payment facilitator unavailable; retry shortly.", free_tier: "/api/gstin" });
  }
};
