"use strict";
const { gstSplit } = require("../lib/validators");
const { send, params } = require("../lib/http");
module.exports = async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  const p = await params(req);
  const result = gstSplit({
    amount: p.amount, rate: p.rate,
    inclusive: p.inclusive, intra_state: p.intra_state,
  });
  return send(res, result.valid ? 200 : 400, result);
};
