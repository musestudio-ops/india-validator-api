// Client-side demo of the India Validator API checks (same rules as the API).
// AI-built by Muse Studio (disclosed). Screening only, not tax advice.
(function () {
  var CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  var STATES = {"01":"Jammu and Kashmir","02":"Himachal Pradesh","03":"Punjab","04":"Chandigarh","05":"Uttarakhand","06":"Haryana","07":"Delhi","08":"Rajasthan","09":"Uttar Pradesh","10":"Bihar","11":"Sikkim","12":"Arunachal Pradesh","13":"Nagaland","14":"Manipur","15":"Mizoram","16":"Tripura","17":"Meghalaya","18":"Assam","19":"West Bengal","20":"Jharkhand","21":"Odisha","22":"Chhattisgarh","23":"Madhya Pradesh","24":"Gujarat","25":"Daman and Diu","26":"Dadra and Nagar Haveli and Daman and Diu","27":"Maharashtra","28":"Andhra Pradesh (old)","29":"Karnataka","30":"Goa","31":"Lakshadweep","32":"Kerala","33":"Tamil Nadu","34":"Puducherry","35":"Andaman and Nicobar Islands","36":"Telangana","37":"Andhra Pradesh","38":"Ladakh","97":"Other Territory","99":"Centre Jurisdiction"};
  function checksum(first14) {
    var factor = 1, sum = 0;
    for (var i = 0; i < first14.length; i++) {
      var code = CHARSET.indexOf(first14[i]);
      if (code < 0) return null;
      var add = factor * code;
      factor = factor === 2 ? 1 : 2;
      sum += Math.floor(add / 36) + (add % 36);
    }
    return CHARSET[(36 - (sum % 36)) % 36];
  }
  function validateGstin(input) {
    var g = String(input || "").trim().toUpperCase().replace(/[\s-]/g, "");
    var errors = [];
    if (g.length !== 15) errors.push("GSTIN must be 15 characters");
    else if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) errors.push("Format must be state + PAN + entity + Z + checksum");
    else {
      if (!STATES[g.slice(0, 2)]) errors.push("Unknown state code " + g.slice(0, 2));
      var exp = checksum(g.slice(0, 14));
      if (exp !== g[14]) errors.push("Checksum mismatch: expected " + exp);
    }
    return { gstin: g, valid: errors.length === 0, state_name: STATES[g.slice(0, 2)] || null, errors: errors };
  }
  var btn = document.getElementById("check");
  if (!btn) return;
  btn.addEventListener("click", function () {
    var v = document.getElementById("gstin").value;
    var r = validateGstin(v);
    var el = document.getElementById("result");
    el.textContent = r.valid
      ? "Valid format — " + r.gstin + " (" + (r.state_name || "unknown state") + "). Registry status still needs an official lookup."
      : "Invalid — " + r.errors.join("; ");
  });
})();
