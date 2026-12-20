"use strict";
// Shared HTTP helpers for Vercel serverless functions.
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Payment, Payment-Signature");
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 65536) req.destroy(); });
    req.on("end", () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch { resolve({}); }
    });
    req.on("error", () => resolve({}));
  });
}
async function params(req) {
  const url = new URL(req.url, "https://placeholder.local");
  const q = Object.fromEntries(url.searchParams.entries());
  if (req.method === "POST") {
    const body = await readBody(req);
    return { ...q, ...body };
  }
  return q;
}
module.exports = { send, params };
