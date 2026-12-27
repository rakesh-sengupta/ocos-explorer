/* =====================================================================
   plots.js -- tiny canvas plotting helpers (no external libraries).
   ===================================================================== */
(function (root) {
  "use strict";

  const COL = {
    ink: "#2b2b2b", grid: "#e4e1d6", muted: "#6b6b6b",
    blue: "#0072B2", verm: "#D55E00", green: "#009E73",
    orange: "#E69F00", purple: "#CC79A7", sky: "#56B4E9", grey: "#9a9a9a"
  };

  function setup(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = "13px 'Atkinson Hyperlegible', Arial, sans-serif";
    return { ctx, w, h };
  }

  function niceTicks(lo, hi, n) {
    const span = hi - lo || 1;
    const raw = span / (n || 5);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= (n || 5)) || 10 * mag;
    const ticks = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(+v.toFixed(10));
    return ticks;
  }

  function fmt(v) {
    if (Math.abs(v) >= 100 || Number.isInteger(v)) return String(Math.round(v));
    return String(+v.toFixed(2));
  }

  /* series: [{x:[], y:[], color, width, dash, label}] */
  function linePlot(canvas, o) {
    const { ctx, w, h } = setup(canvas);
    const m = { l: 56, r: 14, t: 14, b: 44 };
    const pw = w - m.l - m.r, ph = h - m.t - m.b;
    const xs = o.series.flatMap(s => s.x), ys = o.series.flatMap(s => s.y);
    const xlim = o.xlim || [Math.min(...xs), Math.max(...xs)];
    let ylim = o.ylim;
    if (!ylim) {
      const extra = (o.hlines || []).map(l => l.y);
      let lo = Math.min(...ys, ...extra), hi = Math.max(...ys, ...extra);
      const pad = (hi - lo) * 0.08 || 0.1; ylim = [lo - pad, hi + pad];
    }
    const X = v => m.l + (v - xlim[0]) / (xlim[1] - xlim[0]) * pw;
    const Y = v => m.t + ph - (v - ylim[0]) / (ylim[1] - ylim[0]) * ph;

    if (o.shade) { ctx.fillStyle = "#ecebe4"; ctx.fillRect(X(o.shade[0]), m.t, X(o.shade[1]) - X(o.shade[0]), ph); }
    ctx.strokeStyle = COL.grid; ctx.lineWidth = 1; ctx.fillStyle = COL.ink;
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (const t of niceTicks(ylim[0], ylim[1], 5)) {
      ctx.beginPath(); ctx.moveTo(m.l, Y(t)); ctx.lineTo(m.l + pw, Y(t)); ctx.stroke();
      ctx.fillText(fmt(t), m.l - 6, Y(t));
    }
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    (o.xticks || niceTicks(xlim[0], xlim[1], 6)).forEach((t, i) => ctx.fillText(o.xtickLabels ? o.xtickLabels[i] : fmt(t), X(t), m.t + ph + 6));
    ctx.strokeStyle = COL.ink; ctx.beginPath();
    ctx.moveTo(m.l, m.t); ctx.lineTo(m.l, m.t + ph); ctx.lineTo(m.l + pw, m.t + ph); ctx.stroke();
    if (o.xlab) ctx.fillText(o.xlab, m.l + pw / 2, h - 18);
    if (o.ylab) {
      ctx.save(); ctx.translate(14, m.t + ph / 2); ctx.rotate(-Math.PI / 2);
      ctx.textBaseline = "middle"; ctx.fillText(o.ylab, 0, 0); ctx.restore();
    }
    for (const l of (o.hlines || [])) {
      ctx.save(); ctx.strokeStyle = l.color || COL.muted; ctx.setLineDash(l.dash || [4, 4]);
      ctx.beginPath(); ctx.moveTo(m.l, Y(l.y)); ctx.lineTo(m.l + pw, Y(l.y)); ctx.stroke(); ctx.restore();
      if (l.label) { ctx.fillStyle = l.color || COL.muted; ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText(l.label, m.l + pw - 4, Y(l.y) - 2); }
    }
    ctx.save(); ctx.beginPath(); ctx.rect(m.l, m.t, pw, ph); ctx.clip();
    for (const s of o.series) {
      ctx.strokeStyle = s.color || COL.blue; ctx.lineWidth = s.width || 1.6;
      ctx.setLineDash(s.dash || []);
      if (s.line !== false) {
        ctx.beginPath();
        s.x.forEach((xv, i) => { const px = X(xv), py = Y(s.y[i]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.stroke();
      }
      if (s.markers) {
        ctx.setLineDash([]); ctx.fillStyle = "#fff"; ctx.lineWidth = Math.max(1.6, ctx.lineWidth);
        s.x.forEach((xv, i) => { ctx.beginPath(); ctx.arc(X(xv), Y(s.y[i]), 4, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); });
      }
    }
    ctx.restore();
    const lab = o.series.filter(s => s.label);
    if (lab.length && o.legend !== false) {
      let lx = m.l + 10, ly = m.t + 6;
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      for (const s of lab) {
        ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 1.6; ctx.setLineDash(s.dash || []);
        ctx.beginPath(); ctx.moveTo(lx, ly + 6); ctx.lineTo(lx + 22, ly + 6); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = COL.ink; ctx.fillText(s.label, lx + 28, ly + 6);
        ly += 18;
      }
    }
  }

  /* bars: labels[], values[], colors[] */
  function barPlot(canvas, o) {
    const { ctx, w, h } = setup(canvas);
    const m = { l: 56, r: 14, t: 18, b: 44 };
    const pw = w - m.l - m.r, ph = h - m.t - m.b;
    const ylim = o.ylim || [0, Math.max(...o.values) * 1.15 || 1];
    const Y = v => m.t + ph - (v - ylim[0]) / (ylim[1] - ylim[0]) * ph;
    ctx.strokeStyle = COL.grid; ctx.fillStyle = COL.ink; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (const t of niceTicks(ylim[0], ylim[1], 5)) {
      ctx.beginPath(); ctx.moveTo(m.l, Y(t)); ctx.lineTo(m.l + pw, Y(t)); ctx.stroke(); ctx.fillText(fmt(t), m.l - 6, Y(t));
    }
    const n = o.values.length, bw = pw / n;
    o.values.forEach((v, i) => {
      ctx.fillStyle = (o.colors && o.colors[i]) || COL.blue;
      const x0 = m.l + i * bw + bw * 0.15;
      ctx.fillRect(x0, Y(v), bw * 0.7, Y(ylim[0]) - Y(v));
      ctx.fillStyle = COL.ink; ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText(o.labels[i], x0 + bw * 0.35, m.t + ph + 6);
      if (o.valueLabels) { ctx.textBaseline = "bottom"; ctx.fillText(o.valueLabels[i], x0 + bw * 0.35, Y(v) - 2); }
    });
    ctx.strokeStyle = COL.ink; ctx.beginPath(); ctx.moveTo(m.l, m.t); ctx.lineTo(m.l, m.t + ph); ctx.lineTo(m.l + pw, m.t + ph); ctx.stroke();
    ctx.fillStyle = COL.ink; ctx.textAlign = "center"; ctx.textBaseline = "top";
    if (o.xlab) ctx.fillText(o.xlab, m.l + pw / 2, h - 18);
    if (o.ylab) { ctx.save(); ctx.translate(14, m.t + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textBaseline = "middle"; ctx.fillText(o.ylab, 0, 0); ctx.restore(); }
  }

  /* a grey "screen" with dots of the given grey levels */
  function dotDisplay(canvas, greys, seed) {
    const { ctx, w, h } = setup(canvas);
    ctx.fillStyle = "rgb(128,128,128)"; ctx.fillRect(0, 0, w, h);
    const rng = (root.OCOS || {}).makeRng ? root.OCOS.makeRng(seed || 3) : { uniform: Math.random };
    const r = Math.min(w, h) * 0.035, pts = [];
    for (const g of greys) {
      let p, tries = 0;
      do {
        const ang = rng.uniform() * 2 * Math.PI, rad = (0.15 + 0.3 * rng.uniform()) * Math.min(w, h);
        p = [w / 2 + rad * Math.cos(ang), h / 2 + rad * Math.sin(ang)];
        tries++;
      } while (pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 4.5 * r) && tries < 400);
      pts.push(p);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.fillStyle = "#000"; ctx.fillRect(w / 2 - 6, h / 2 - 1, 12, 2); ctx.fillRect(w / 2 - 1, h / 2 - 6, 2, 12);
  }

  root.Plots = { COL, linePlot, barPlot, dotDisplay };
})(window);
