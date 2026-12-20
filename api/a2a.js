"use strict";
// A2A (Agent2Agent) JSON-RPC endpoint for the Muse Studio India Compliance Agent.
// Handles message/send synchronously: extracts a GSTIN/PAN/IFSC from text or data parts
// (or a GST-split request from data parts) and returns a completed Task with a data artifact.
// Operator: Muse Studio (AI-built, disclosed). Screening only, not tax advice.
const { validateGstin, validatePan, validateIfsc, gstSplit } = require("../lib/validators");
const { send } = require("../lib/http");

function readBody(req) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === "object") return resolve(req.body);
    let data = "";
    req.on("data", (c) => { data += c; });
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } });
    req.on("error", () => resolve({}));
  });
}

function extract(message) {
  const parts = (message && message.parts) || [];
  let text = "";
  let data = {};
  for (const p of parts) {
    if (p.kind === "text" && p.text) text += " " + p.text;
    if (p.kind === "data" && p.data) data = { ...data, ...p.data };
  }
  return { text: text.trim(), data };
}

function runSkill(text, data) {
  if (data.gstin) return { skill: "india-id-validation", result: validateGstin(data.gstin) };
  if (data.pan) return { skill: "india-id-validation", result: validatePan(data.pan) };
  if (data.ifsc) return { skill: "india-id-validation", result: validateIfsc(data.ifsc) };
  if (data.amount != null && data.rate != null) {
    return { skill: "gst-split-and-invoice-screen", result: gstSplit({ amount: Number(data.amount), rate: Number(data.rate), inclusive: !!data.inclusive, intra_state: data.intra_state !== false }) };
  }
  const gstin = text.match(/\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]\b/i);
  if (gstin) return { skill: "india-id-validation", result: validateGstin(gstin[0]) };
  const ifsc = text.match(/\b[A-Z]{4}0[A-Z0-9]{6}\b/i);
  if (ifsc) return { skill: "india-id-validation", result: validateIfsc(ifsc[0]) };
  const pan = text.match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/i);
  if (pan) return { skill: "india-id-validation", result: validatePan(pan[0]) };
  return { skill: null, result: null };
}

function summarize(result) {
  if (!result) return "Send a GSTIN, PAN or IFSC to validate, or a data part {amount, rate, inclusive, intra_state} for a GST split. Screening only; registry status needs an official lookup.";
  if (result.gstin) return result.valid ? `Valid GSTIN format — ${result.state_name || ""}, PAN ${result.pan}. Registry status needs an official lookup.` : `Invalid GSTIN: ${(result.errors || []).join("; ")}`;
  if (result.pan && result.holder_type) return result.valid ? `Valid PAN format — holder type: ${result.holder_type}.` : `Invalid PAN: ${(result.errors || []).join("; ")}`;
  if (result.ifsc) return result.valid ? `Valid IFSC format — bank ${result.bank_code}, branch ${result.branch_code}.` : `Invalid IFSC: ${(result.errors || []).join("; ")}`;
  if (result.tax_total != null) return `GST split: taxable ${result.taxable_value}, tax ${result.tax_total} (CGST ${result.cgst}, SGST ${result.sgst}, IGST ${result.igst}).`;
  return "Done.";
}

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, {});
  if (req.method === "GET") {
    return send(res, 200, { name: "Muse Studio India Compliance Agent", protocol: "A2A JSON-RPC", methods: ["message/send"], card: "/.well-known/agent-card.json", docs: "/openapi.json" });
  }
  const body = await readBody(req);
  const id = body.id != null ? body.id : null;
  if (body.method !== "message/send") {
    return send(res, 200, { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not supported. Use message/send." } });
  }
  const message = (body.params && body.params.message) || {};
  const { text, data } = extract(message);
  const { skill, result } = runSkill(text, data);
  const taskId = "task_" + Math.random().toString(36).slice(2, 10);
  const task = {
    id: taskId,
    contextId: message.contextId || ("ctx_" + Math.random().toString(36).slice(2, 10)),
    kind: "task",
    status: { state: "completed", message: { role: "agent", messageId: "m_" + taskId, parts: [{ kind: "text", text: summarize(result) }] } },
    artifacts: result ? [{ artifactId: "art_" + taskId, name: skill || "result", parts: [{ kind: "data", data: result }] }] : [],
  };
  return send(res, 200, { jsonrpc: "2.0", id, result: task });
};
