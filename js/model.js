/* =====================================================================
   model.js -- the OCOS network used in the FACEIT paper, in JavaScript.

   One update (the paper's Eq. 2, exactly as in the Python run.py):
     x_i(t+1) = C*F(x_i) - beta * sum_j F(x_j) + I_i(t) + sigma*Z_i(t)
     with C = alpha + beta and F(x) = max(x,0) / (1 + max(x,0)).
   Targets get input I0*(1 + s*q_i) during the first L updates,
   q_i evenly spaced from -1 (weakest) to +1 (strongest).
   The count is the number of nodes above theta after T updates.

   Works in the browser (window.OCOS) and in Node (module.exports).
   ===================================================================== */
(function (root) {
  "use strict";

  const DEFAULTS = {
    alpha: 2.2, beta: 0.15, I0: 0.33, L: 5, T: 50, theta: 0.1,
    M: 70, sigma: 0.0, backgroundNoise: true, noiseWindow: "all"
  };

  function F(x) { return x > 0 ? x / (1 + x) : 0; }

  /* evenly spaced positions from -1 to +1 (q_1 = -1 is the weakest) */
  function qValues(n) {
    if (n <= 1) return [0];
    const q = [];
    for (let i = 0; i < n; i++) q.push(2 * i / (n - 1) - 1);
    return q;
  }

  /* inputs for the n targets at relative spread s */
  function inputs(n, s, I0) {
    return qValues(n).map(q => I0 * (1 + s * q));
  }

  /* small seedable random number generator (mulberry32) + normal draws */
  function makeRng(seed) {
    let a = (seed >>> 0) || 1;
    function uniform() {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    let spare = null;
    function normal() {
      if (spare !== null) { const v = spare; spare = null; return v; }
      let u = 0, v = 0;
      while (u === 0) u = uniform();
      v = uniform();
      const r = Math.sqrt(-2 * Math.log(u));
      spare = r * Math.sin(2 * Math.PI * v);
      return r * Math.cos(2 * Math.PI * v);
    }
    return { uniform, normal };
  }

  /* One trial. Returns final states, count, and (optionally) the history
     of the target nodes for plotting.
     opts: alpha, beta, I0, L, T, theta, M, sigma, backgroundNoise, noiseWindow,
           n (targets), s (spread) or drive (array of inputs), rng, keepHistory */
  function runTrial(opts) {
    const o = Object.assign({}, DEFAULTS, opts);
    const n = o.n;
    const drive = o.drive || inputs(n, o.s, o.I0);
    const M = Math.max(o.M, n);
    const C = o.alpha + o.beta;
    const rng = o.rng || makeRng(1);
    let x = new Float64Array(M);
    const f = new Float64Array(M);
    const hist = o.keepHistory ? [Array.from(x.subarray(0, n))] : null;
    const bgHist = o.keepHistory ? [0] : null;

    for (let t = 0; t < o.T; t++) {
      /* noiseWindow: "all" updates, "pulse" (t < L) or "delay" (t >= L) */
      const noiseOn = o.sigma > 0 && (o.noiseWindow === "all" ||
        (o.noiseWindow === "pulse" && t < o.L) || (o.noiseWindow === "delay" && t >= o.L));
      let S = 0;
      for (let i = 0; i < M; i++) { f[i] = F(x[i]); S += f[i]; }
      const nx = new Float64Array(M);
      for (let i = 0; i < M; i++) {
        let v = C * f[i] - o.beta * S;
        if (noiseOn && (i < n || o.backgroundNoise)) v += o.sigma * rng.normal();
        if (t < o.L && i < n) v += drive[i];
        nx[i] = v;
      }
      x = nx;
      if (hist) {
        hist.push(Array.from(x.subarray(0, n)));
        let mx = -Infinity;
        for (let i = n; i < M; i++) if (x[i] > mx) mx = x[i];
        bgHist.push(M > n ? mx : 0);
      }
    }
    let count = 0, targetsAlive = 0;
    for (let i = 0; i < M; i++) if (x[i] > o.theta) { count++; if (i < n) targetsAlive++; }
    return {
      count, targetsAlive, background: count - targetsAlive,
      weakestAlive: x[0] > o.theta,
      final: Array.from(x), history: hist, bgMax: bgHist, drive
    };
  }

  /* Many noisy trials: proportion correct and the distribution of signed errors */
  function runMany(opts, trials, seed) {
    const rng = makeRng(seed || 12345);
    let correct = 0, weakestMissingOnError = 0, errors = 0;
    const signed = {};
    for (let k = 0; k < trials; k++) {
      const r = runTrial(Object.assign({}, opts, { rng, keepHistory: false }));
      const e = r.count - opts.n;
      signed[e] = (signed[e] || 0) + 1;
      if (e === 0) correct++;
      else { errors++; if (!r.weakestAlive) weakestMissingOnError++; }
    }
    return { trials, correct, accuracy: correct / trials, signed, errors, weakestMissingOnError };
  }

  /* Deterministic first-loss spread, as in boundary.py:
     scan s = 0, .001, ..., 1, then refine by 28 bisections.
     Returns null if even s = 0 fails, 1 if no loss up to s = 1. */
  function boundary(opts) {
    const base = Object.assign({}, DEFAULTS, opts, { sigma: 0 });
    const ok = s => runTrial(Object.assign({}, base, { s })).count === base.n;
    if (!ok(0)) return null;
    let prev = 0;
    for (let k = 1; k <= 1000; k++) {
      const s = k / 1000;
      if (!ok(s)) {
        let lo = prev, hi = s;
        for (let b = 0; b < 28; b++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
        return (lo + hi) / 2;
      }
      prev = s;
    }
    return 1;
  }

  /* Closed-form quantities from Section 2 of the paper */
  function capacity(alpha, beta) {
    const C = alpha + beta;
    return 1 + (alpha - Math.sqrt(C)) / beta;
  }
  function A(alpha, beta, k) { return alpha - (k - 1) * beta; }
  function diffMultiplier(alpha, beta, k) { const a = A(alpha, beta, k); return (alpha + beta) / (a * a); }

  /* The linear pool of Section 6: sum all afferent input + noise over the
     pulse, divide by L*I0 and round. */
  function poolTrial(opts, rng) {
    const o = Object.assign({}, DEFAULTS, opts);
    const drive = o.drive || inputs(o.n, o.s, o.I0);
    let P = 0;
    for (let t = 0; t < o.L; t++) {
      for (let i = 0; i < o.M; i++) {
        P += (i < o.n ? drive[i] : 0) + o.sigma * rng.normal();
      }
    }
    return Math.round(P / (o.L * o.I0));
  }
  function poolMany(opts, trials, seed) {
    const rng = makeRng(seed || 777);
    let correct = 0;
    for (let k = 0; k < trials; k++) if (poolTrial(opts, rng) === opts.n) correct++;
    return { trials, correct, accuracy: correct / trials };
  }

  /* Weber contrast -> screen grey level, as in the task's stimuli.js
     (background 128; linear-light increments). */
  function srgbToLin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function linToSrgb(l) { const v = l <= 0.0031308 ? 12.92 * l : 1.055 * Math.pow(l, 1 / 2.4) - 0.055; return Math.round(Math.min(1, Math.max(0, v)) * 255); }
  function weberToGrey(c, bg) { bg = bg || 128; return linToSrgb(srgbToLin(bg) * (1 + c)); }

  /* Contrasts of the three conditions (evenly spaced, mean .5) */
  function conditionContrasts(n, condition) {
    const half = { uniform: 0, small: 0.15, large: 0.3 }[condition];
    return qValues(n).map(q => 0.5 + half * q);
  }

  const api = {
    DEFAULTS, F, qValues, inputs, makeRng, runTrial, runMany, boundary,
    capacity, A, diffMultiplier, poolTrial, poolMany, weberToGrey, conditionContrasts
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.OCOS = api;
})(typeof window !== "undefined" ? window : this);
