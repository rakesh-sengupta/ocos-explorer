/* Checks the JavaScript model against the numbers in the FACEIT paper.
   Run:  node tests/check_model.js            (takes about a minute)  */
"use strict";
const O = require("../js/model.js");

let failures = 0;
function check(label, got, want, tol) {
  const ok = Math.abs(got - want) <= tol;
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}: ${got.toFixed(4)} (paper ${want}, tolerance ${tol})`);
}

/* 1. Deterministic first-loss spreads at update 50 (paper Table 1 / bounds.csv) */
const exact50 = {
  0.13: [0.9040, 0.8229, 0.7297, 0.6021, 0.2905],
  0.15: [0.8884, 0.7914, 0.6715, 0.4468, 0.0059],
  0.17: [0.8726, 0.7579, 0.5991, 0.1040]
};
for (const [b, vals] of Object.entries(exact50)) {
  vals.forEach((v, i) => check(`boundary beta=${b} N=${i + 2}`, O.boundary({ beta: +b, n: i + 2 }), v, 0.0005));
}

/* 2. Closed forms (Section 2) */
check("capacity K, beta=.15", O.capacity(2.2, 0.15), 5.45, 0.005);
check("C/A^2, N=4, beta=.15", O.diffMultiplier(2.2, 0.15, 4), 0.767, 0.0005);

/* 3. Noisy accuracy, 5000 trials (paper: Monte Carlo SE at most .0071) */
const noisy = { sigma: 0.03, beta: 0.15 };
check("N=4, s=.6, noise everywhere", O.runMany({ ...noisy, n: 4, s: 0.6 }, 5000, 11).accuracy, 0.4850, 0.03);
check("N=4, s=.6, targets-only noise", O.runMany({ ...noisy, n: 4, s: 0.6, backgroundNoise: false }, 5000, 12).accuracy, 0.9268, 0.03);
check("N=4, s=.6, pulse-only noise", O.runMany({ ...noisy, n: 4, s: 0.6, noiseWindow: "pulse" }, 5000, 16).accuracy, 0.4986, 0.03);
check("N=4, s=.6, delay-only noise", O.runMany({ ...noisy, n: 4, s: 0.6, noiseWindow: "delay" }, 5000, 17).accuracy, 1.0, 0.005);
check("N=5, uniform", O.runMany({ ...noisy, n: 5, s: 0 }, 5000, 13).accuracy, 0.6610, 0.03);
check("N=3, s=.6", O.runMany({ ...noisy, n: 3, s: 0.6 }, 5000, 14).accuracy, 0.9810, 0.03);
check("linear pool, N=4", O.poolMany({ sigma: 0.03, n: 4, s: 0.6 }, 5000, 15).accuracy, 0.8584, 0.03);

/* 4. Grey levels of the task (large spread, 5 dots) */
const greys = O.conditionContrasts(5, "large").map(c => O.weberToGrey(c));
console.log("grey levels, large spread, 5 dots:", greys.join(" "), "(task: 139 147 154 161 167)");
if (greys.join(" ") !== "139 147 154 161 167") failures++;

console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
