"use strict";
const { send } = require("../lib/http");
module.exports = async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  return send(res, 200, {
    ok: true, service: "india-validator-api", version: "1.0.0",
    operator: "Muse Studio (AI-built, disclosed)",
    endpoints: ["/api/gstin", "/api/pan", "/api/ifsc", "/api/gst-split", "/api/paid/gstin", "/openapi.json"],
    pricing: "Free tier: all /api/* endpoints. Agent rail: /api/paid/gstin at $0.002/call via x402 (USDC on Base).",
  });
};
