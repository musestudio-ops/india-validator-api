"use strict";
const { validateIfsc } = require("../lib/validators");
const { send, params } = require("../lib/http");
module.exports = async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  const p = await params(req);
  const value = p.ifsc || p.value || "";
  if (!value) return send(res, 400, { error: "Pass ?ifsc=... (GET) or {\"ifsc\":\"...\"} (POST)", docs: "/openapi.json" });
  return send(res, 200, validateIfsc(value));
};
