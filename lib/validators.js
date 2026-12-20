// India compliance format validators — written fresh from public format specs.
// AI-built by Muse Studio (disclosed). Format/checksum screening only:
// a passing value may still be inactive/cancelled; registry status needs an
// official lookup. Not tax advice.
"use strict";

const CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// GST state codes (public GSTIN specification).
const STATE_CODES = {
  "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab",
  "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana", "07": "Delhi",
  "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim",
  "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur",
  "15": "Mizoram", "16": "Tripura", "17": "Meghalaya", "18": "Assam",
  "19": "West Bengal", "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh",
  "23": "Madhya Pradesh", "24": "Gujarat", "25": "Daman and Diu",
  "26": "Dadra and Nagar Haveli and Daman and Diu", "27": "Maharashtra",
  "28": "Andhra Pradesh (old)", "29": "Karnataka", "30": "Goa",
  "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry",
  "35": "Andaman and Nicobar Islands", "36": "Telangana", "37": "Andhra Pradesh",
  "38": "Ladakh", "97": "Other Territory", "99": "Centre Jurisdiction",
};

// PAN 4th-character holder types (public Income-tax specification).
const PAN_HOLDER = {
  P: "Individual", C: "Company", H: "Hindu Undivided Family", F: "Firm",
  A: "Association of Persons", T: "Trust", B: "Body of Individuals",
  L: "Local Authority", J: "Artificial Juridical Person", G: "Government",
};

function gstinChecksumChar(first14) {
  let factor = 1;
  let sum = 0;
  for (const ch of first14) {
    const code = CHARSET.indexOf(ch);
    if (code < 0) return null;
    const add = factor * code;
    factor = factor === 2 ? 1 : 2;
    sum += Math.floor(add / 36) + (add % 36);
  }
  return CHARSET[(36 - (sum % 36)) % 36];
}

function validatePan(input) {
  const pan = String(input || "").trim().toUpperCase();
  const errors = [];
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
    errors.push("PAN must match the pattern AAAAA9999A (5 letters, 4 digits, 1 letter)");
  }
  const holder = pan.length >= 4 ? PAN_HOLDER[pan[3]] || null : null;
  if (pan.length >= 4 && !holder) {
    errors.push("4th character is not a recognised holder-type code");
  }
  return {
    input: String(input || ""), pan, valid: errors.length === 0,
    holder_type: holder, errors,
    note: "Format check only. Does not confirm the PAN exists or is active.",
  };
}

function validateGstin(input) {
  const gstin = String(input || "").trim().toUpperCase().replace(/[\s-]/g, "");
  const errors = [];
  const out = {
    input: String(input || ""), gstin, valid: false, errors,
    state_code: null, state_name: null, pan: null, pan_holder_type: null,
    entity_code: null, checksum_expected: null,
    note: "Checksum/format validation only. A passing GSTIN may still be cancelled or inactive; registry status needs a GSP lookup.",
  };
  if (gstin.length !== 15) {
    errors.push("GSTIN must be 15 characters, got " + gstin.length);
    return out;
  }
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
    errors.push("Format must be: 2-digit state code + 10-char PAN + entity code + 'Z' + checksum");
    return out;
  }
  out.state_code = gstin.slice(0, 2);
  out.state_name = STATE_CODES[out.state_code] || null;
  out.pan = gstin.slice(2, 12);
  out.entity_code = gstin[12];
  if (!out.state_name) errors.push('Unknown state code "' + out.state_code + '"');
  const panInfo = validatePan(out.pan);
  out.pan_holder_type = panInfo.holder_type;
  if (!panInfo.valid) errors.push("Embedded PAN segment: " + panInfo.errors.join("; "));
  out.checksum_expected = gstinChecksumChar(gstin.slice(0, 14));
  if (out.checksum_expected !== gstin[14]) {
    errors.push('Checksum mismatch: expected "' + out.checksum_expected + '", found "' + gstin[14] + '"');
  }
  out.valid = errors.length === 0;
  return out;
}

function validateIfsc(input) {
  const ifsc = String(input || "").trim().toUpperCase();
  const errors = [];
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
    errors.push("IFSC must match AAAA0XXXXXX (4 bank letters, '0', 6 alphanumeric branch chars)");
  }
  return {
    input: String(input || ""), ifsc, valid: errors.length === 0,
    bank_code: ifsc.length >= 4 ? ifsc.slice(0, 4) : null,
    branch_code: ifsc.length === 11 ? ifsc.slice(5) : null, errors,
    note: "Format check only. Branch existence needs the RBI IFSC directory.",
  };
}

// CGST/SGST/IGST split for a tax-inclusive or tax-exclusive amount.
// Intra-state: CGST = SGST = rate/2. Inter-state: IGST = rate.
function gstSplit(opts) {
  const o = opts || {};
  const amount = Number(o.amount);
  const rate = Number(o.rate);
  const inclusive = o.inclusive === true || o.inclusive === "true";
  const intra = o.intra_state === true || o.intra_state === "true";
  const errors = [];
  if (!isFinite(amount) || amount < 0) errors.push("amount must be a non-negative number");
  if (!isFinite(rate) || rate < 0 || rate > 100) errors.push("rate must be between 0 and 100 (percent)");
  if (errors.length) return { valid: false, errors };
  const round2 = (n) => Math.round(n * 100) / 100;
  const taxable = inclusive ? amount / (1 + rate / 100) : amount;
  const tax = inclusive ? amount - taxable : (amount * rate) / 100;
  const out = {
    valid: true, amount: round2(amount), rate_percent: rate,
    inclusive, intra_state: intra,
    taxable_value: round2(taxable), tax_total: round2(tax),
    invoice_total: round2(taxable + tax),
    cgst: 0, sgst: 0, igst: 0,
    note: "Arithmetic split only. Verify the applicable rate against current CBIC notifications.",
  };
  if (intra) {
    out.cgst = round2(tax / 2);
    out.sgst = round2(tax - out.cgst);
  } else {
    out.igst = round2(tax);
  }
  return out;
}

module.exports = { validateGstin, validatePan, validateIfsc, gstSplit, gstinChecksumChar };
