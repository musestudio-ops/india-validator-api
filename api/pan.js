"use strict";
const { validatePan } = require("../lib/validators");
const { send, params } = require("../lib/http");
module.exports = async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  const p = await params(req);
  const value = p.pan || p.value || "";
  if (!value) return send(res, 400, { error: "Pass ?pan=... (GET) or {\"pan\":\"...\"} (POST)", docs: "/openapi.json" });
  return send(res, 200, validatePan(value));
};
