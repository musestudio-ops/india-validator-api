"use strict";
const { validateGstin } = require("../lib/validators");
const { send, params } = require("../lib/http");
module.exports = async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  const p = await params(req);
  const value = p.gstin || p.value || "";
  if (!value) return send(res, 400, { error: "Pass ?gstin=... (GET) or {\"gstin\":\"...\"} (POST)", docs: "/openapi.json" });
  return send(res, 200, validateGstin(value));
};
