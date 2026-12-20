"use strict";
// Zero-dependency tests: node test/validators.test.js
const assert = require("node:assert");
const { validateGstin, validatePan, validateIfsc, gstSplit, gstinChecksumChar } = require("../lib/validators");

let pass = 0;
function check(name, fn) { fn(); pass++; console.log("ok - " + name); }

// Well-known public example GSTIN (Maharashtra).
check("valid GSTIN example passes", () => {
  const r = validateGstin("27AAPFU0939F1ZV");
  assert.equal(r.valid, true, JSON.stringify(r.errors));
  assert.equal(r.state_name, "Maharashtra");
  assert.equal(r.pan, "AAPFU0939F");
});
check("checksum round-trip", () => {
  const base = "29AAECI4567L1Z";
  const c = gstinChecksumChar(base);
  assert.ok(c);
  const r = validateGstin(base + c);
  assert.equal(r.valid, true, JSON.stringify(r.errors));
  assert.equal(r.state_name, "Karnataka");
});
check("bad checksum fails", () => {
  const r = validateGstin("27AAPFU0939F1ZA");
  assert.equal(r.valid, false);
  assert.ok(r.errors.some((e) => e.includes("Checksum")));
});
check("short GSTIN fails", () => {
  assert.equal(validateGstin("27AAPF").valid, false);
});
check("lowercase + spaces normalized", () => {
  assert.equal(validateGstin(" 27aapfu0939f1zv ").valid, true);
});
check("valid PAN", () => {
  const r = validatePan("AAPFU0939F");
  assert.equal(r.valid, true);
  assert.equal(r.holder_type, "Firm");
});
check("invalid PAN holder code fails", () => {
  assert.equal(validatePan("AAAZU0939F").valid, false);
});
check("valid IFSC", () => {
  const r = validateIfsc("SBIN0123456");
  assert.equal(r.valid, true);
  assert.equal(r.bank_code, "SBIN");
  assert.equal(r.branch_code, "123456");
});
check("invalid IFSC fails", () => {
  assert.equal(validateIfsc("SBIN1123456").valid, false);
});
check("GST split intra-state exclusive", () => {
  const r = gstSplit({ amount: 1000, rate: 18, inclusive: false, intra_state: true });
  assert.equal(r.valid, true);
  assert.equal(r.tax_total, 180);
  assert.equal(r.cgst, 90);
  assert.equal(r.sgst, 90);
  assert.equal(r.igst, 0);
  assert.equal(r.invoice_total, 1180);
});
check("GST split inter-state inclusive", () => {
  const r = gstSplit({ amount: 1180, rate: 18, inclusive: true, intra_state: false });
  assert.equal(r.valid, true);
  assert.equal(r.taxable_value, 1000);
  assert.equal(r.igst, 180);
});
check("GST split rejects bad input", () => {
  assert.equal(gstSplit({ amount: -5, rate: 18 }).valid, false);
});

console.log("\n" + pass + " tests passed");
