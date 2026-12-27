/* =====================================================================
   pages.js -- the content of the explorer, one object per page.
   Each page has: id, part (shown in the top bar), title, html(), setup(root)
   ===================================================================== */
(function (root) {
  "use strict";
  const O = root.OCOS, P = root.Plots, C = P.COL;

  /* ---------- small builders ---------- */
  function box(kind, tag, inner) { return `<div class="box ${kind}"><span class="tag">${tag}</span>${inner}</div>`; }
  const SHORT = s => box("short", "IN SHORT", s);
  const DO = s => box("do", "DO THIS", s);
  const RULE = s => box("rule", "KEY IDEA", s);
  const NOTE = s => box("note", "NOTE", s);
  const STUCK = s => box("stuck", "IF YOU ARE STUCK", s);

  const REMIND = (id, label) => `<p class="remind">Maths reminder: <a data-goid="${id}" tabindex="0">${label}</a></p>`;
  function slider(id, label, min, max, step, val) {
    return `<div class="ctrl"><label for="${id}">${label} <b id="${id}-v">${val}</b></label>
      <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  }
  function select(id, label, opts, val) {
    return `<div class="ctrl"><label for="${id}">${label}</label><select id="${id}">${
      opts.map(o => `<option value="${o[0]}"${o[0] == val ? " selected" : ""}>${o[1]}</option>`).join("")}</select></div>`;
  }
  function check(id, label, on) {
    return `<div class="ctrl"><label><span><input type="checkbox" id="${id}"${on ? " checked" : ""}> ${label}</span></label></div>`;
  }
  /* Quiz: options = [[text, isRight, why], ...] */
  const QUIZ = root.QUIZ_ANSWERS = root.QUIZ_ANSWERS || {};
  const QUIZ_DEFS = root.QUIZ_DEFS = root.QUIZ_DEFS || {};
  function quiz(id, q, options) {
    QUIZ_DEFS[id] = { q, options };
    return `<div class="quiz" data-quiz="${id}"><div class="q">Check yourself: ${q}</div>${
      options.map((o, k) => `<button class="opt" data-k="${k}">${o[0]}</button>`).join("")}
      <div class="fb" aria-live="polite"></div></div>`;
  }
  function wireQuizzes(rootEl, pageIndex) {
    rootEl.querySelectorAll(".quiz").forEach(qd => {
      const id = qd.dataset.quiz, def = QUIZ_DEFS[id], fb = qd.querySelector(".fb");
      const mark = (k, record) => {
        const o = def.options[k];
        qd.querySelectorAll("button.opt").forEach(b => b.classList.remove("right", "wrong"));
        qd.querySelector(`button.opt[data-k="${k}"]`).classList.add(o[1] ? "right" : "wrong");
        fb.innerHTML = (o[1] ? "<b class='ok'>✓</b> " : "<b class='bad'>Not quite.</b> ") + o[2];
        if (record) {
          const prev = QUIZ[id];
          QUIZ[id] = { page: pageIndex, question: def.q, first_choice: prev ? prev.first_choice : o[0],
            right_first_time: prev ? prev.right_first_time : !!o[1],
            last_choice: o[0], tries: (prev ? prev.tries : 0) + 1 };
        }
      };
      qd.querySelectorAll("button.opt").forEach(b => b.addEventListener("click", () => mark(+b.dataset.k, true)));
      if (QUIZ[id]) {
        const k = def.options.findIndex(o => o[0] === QUIZ[id].last_choice);
        if (k >= 0) mark(k, false);
      }
    });
  }
  function bindSliders(rootEl, ids, fmt, onChange) {
    ids.forEach(id => {
      const el = rootEl.querySelector("#" + id), out = rootEl.querySelector("#" + id + "-v");
      const show = () => { if (out) out.textContent = fmt && fmt[id] ? fmt[id](+el.value) : el.value; };
      el.addEventListener("input", () => { show(); onChange(); });
      show();
    });
  }
  const $ = (rootEl, id) => rootEl.querySelector("#" + id);
  const val = (rootEl, id) => +$(rootEl, id).value;
  const f2 = v => (+v).toFixed(2), f3 = v => (+v).toFixed(3);
  const pct = v => (100 * v).toFixed(1) + "%";
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  /* colours for target nodes: weakest in vermilion, others in blues/greens */
  function nodeColours(n) {
    const pal = [C.verm, C.orange, C.purple, C.green, C.sky, C.blue, "#000000"];
    if (n === 1) return [C.blue];
    return range(0, n - 1).map(i => i === 0 ? C.verm : pal[Math.min(i, pal.length - 1)]);
  }
  function traceSeries(res, n) {
    const cols = nodeColours(n);
    const T = res.history.length;
    const xs = range(0, T - 1);
    return range(0, n - 1).map(i => ({
      x: xs, y: res.history.map(h => h[i]), color: cols[i], width: i === 0 ? 3 : 1.8,
      label: n <= 7 ? (i === 0 ? "dot 1 (weakest)" : (i === n - 1 && n > 1 ? `dot ${n} (strongest)` : `dot ${i + 1}`)) : null
    }));
  }

  /* ---------- the schematic used on the "big picture" page ---------- */
  const schematic = `
  <svg viewBox="0 0 640 250" width="100%" style="max-width:640px" role="img"
       aria-label="Five dots of different grey each feed one node. Each node excites itself and all nodes feed a shared pool of inhibition that pushes every node down.">
    <rect x="0" y="0" width="640" height="70" rx="8" fill="#808080"/>
    <text x="10" y="18" font-size="13" fill="#fff">the screen</text>
    ${[0, 1, 2, 3, 4].map(i => {
      const g = [139, 147, 154, 161, 167][i], x = 100 + i * 110;
      return `<circle cx="${x}" cy="42" r="14" fill="rgb(${g},${g},${g})"/>
        <line x1="${x}" y1="58" x2="${x}" y2="110" stroke="#444" stroke-width="2" marker-end="url(#ar)"/>
        <circle cx="${x}" cy="135" r="22" fill="#fff" stroke="${i === 0 ? C.verm : C.blue}" stroke-width="3"/>
        <text x="${x}" y="140" font-size="14" text-anchor="middle">x${i + 1}</text>
        <path d="M ${x + 16} 118 C ${x + 52} 92, ${x + 52} 150, ${x + 24} 145" fill="none" stroke="${C.green}" stroke-width="2" marker-end="url(#arg)"/>
        <line x1="${x}" y1="157" x2="${x}" y2="200" stroke="${C.verm}" stroke-width="2" stroke-dasharray="4 3"/>`;
    }).join("")}
    <rect x="70" y="200" width="500" height="26" rx="6" fill="#fdf0e3" stroke="${C.orange}"/>
    <text x="320" y="218" font-size="14" text-anchor="middle">shared inhibition: everyone is pushed down by β × (total activity)</text>
    <text x="590" y="110" font-size="13" fill="${C.green}">+ self</text>
    <text x="590" y="126" font-size="13" fill="${C.green}">excitation</text>
    <defs>
      <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#444"/></marker>
      <marker id="arg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.green}"/></marker>
    </defs>
  </svg>`;

  /* =================================================================== */
  const pages = [];

  /* ---------- 0. Welcome ---------- */
  pages.push({
    id: "welcome", part: "Start", title: "Welcome",
    html: () => `
      <h1>OCOS explorer: how a small network counts dots</h1>
      <p class="lead">This site lets you <b>play with the computer model</b> behind your paper.
      Every number you see is computed live, in your browser, by the same rule the paper uses.</p>
      ${SHORT(`<ul>
        <li>About <b>1 hour</b> in total; two sittings is fine. You can stop and come back any time.</li>
        <li><b>Part 0 (Maths toolkit)</b> covers the maths you need from scratch: symbols, slopes, repeated rules, multipliers and chance.
            Comfortable with these already? Skip to Part 1 from the contents below.</li>
        <li>Move with the <b>Back</b> and <b>Next</b> buttons at the bottom. Nothing is timed.</li>
        <li><b>Nothing is sent anywhere.</b> No login, no data collection. Your quiz answers stay in this tab
            unless you download them on the last page.</li>
        <li>No coding needed. You only move sliders and press buttons.</li></ul>`)}
      ${DO(`On each page: <b>(1)</b> read the short text, <b>(2)</b> make a guess <i>before</i> you press a button,
        <b>(3)</b> press it and compare, <b>(4)</b> answer the little check question. Wrong answers are fine —
        the feedback explains why.`)}
      <h2>Contents</h2>
      <ol class="contents" start="0">${pages.map((p, k) => `<li><a data-go="${k}" tabindex="0">${p.title}</a></li>`).join("")}</ol>
      ${NOTE(`Words in <b>bold</b> are explained in the glossary on the last page. Greek letters:
        α = “alpha”, β = “beta”, θ = “theta”, σ = “sigma”.`)}
      <p class="footer-note">Model: on-centre off-surround (OCOS) recurrent network, as in Sengupta et&nbsp;al. (2014)
        and the FACEIT paper draft. Built with jsPsych (de Leeuw et al., 2023).</p>`,
    setup: el => el.querySelectorAll("[data-go]").forEach(a => {
      const go = () => root.OCOSNAV.go(+a.dataset.go);
      a.addEventListener("click", go);
      a.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    })
  });

  /* =================================================================
     PART 0: MATHS TOOLKIT (for readers new to equations)
     ================================================================= */
  const MPART = "Part 0 · Maths toolkit";

  /* cobweb path for a rule f, starting from x0 on the x-axis */
  function cobwebPath(f, x0, steps) {
    const xs = [x0], ys = [0];
    let x = x0;
    for (let k = 0; k < steps; k++) {
      const y = f(x);
      xs.push(x); ys.push(y);      /* up (or down) to the curve */
      xs.push(y); ys.push(y);      /* across to the diagonal */
      x = y;
      if (!isFinite(x) || Math.abs(x) > 1e6) break;
    }
    return { x: xs, y: ys };
  }
  function iterate(f, x0, steps) {
    const out = [x0]; let x = x0;
    for (let k = 0; k < steps; k++) { x = f(x); out.push(x); if (!isFinite(x) || Math.abs(x) > 1e6) break; }
    return out;
  }

  /* ---------- M1. Symbols, sums and means ---------- */
  pages.push({
    id: "m_symbols", part: MPART, title: "Maths 1 · Reading the symbols",
    html: () => `
      <h1>Maths 1 · Reading the symbols</h1>
      ${SHORT(`A symbol is just a <b>short name for a number</b>. Nothing more. Once you know what each name stands for,
        an equation is a sentence you can read aloud.`)}
      <p>If equations make you nervous, this part is for you. If you are comfortable, use <b>Contents</b> to jump to Part 1;
      you can always come back. Every later page has a “maths reminder” link to the page it needs.</p>
      <h2>The names used in the paper</h2>
      <table class="t"><thead><tr><th>symbol</th><th style="text-align:left">say it as</th><th style="text-align:left">what it is</th><th>value</th></tr></thead><tbody>
        <tr><td>x</td><td style="text-align:left">“x”</td><td style="text-align:left">activity of a node</td><td>changes</td></tr>
        <tr><td>x<sub>i</sub></td><td style="text-align:left">“x sub i”</td><td style="text-align:left">activity of node number i</td><td>changes</td></tr>
        <tr><td>x<sub>i,t</sub></td><td style="text-align:left">“x sub i, t”</td><td style="text-align:left">activity of node i at time step t</td><td>changes</td></tr>
        <tr><td>N</td><td style="text-align:left">“N”</td><td style="text-align:left">number of dots</td><td>1–7</td></tr>
        <tr><td>M</td><td style="text-align:left">“M”</td><td style="text-align:left">number of nodes in total</td><td>70</td></tr>
        <tr><td>α</td><td style="text-align:left">“alpha”</td><td style="text-align:left">self-excitation</td><td>2.2</td></tr>
        <tr><td>β</td><td style="text-align:left">“beta”</td><td style="text-align:left">inhibition</td><td>.13, .15, .17</td></tr>
        <tr><td>C</td><td style="text-align:left">“C”</td><td style="text-align:left">shorthand for α + β</td><td>2.35</td></tr>
        <tr><td>θ</td><td style="text-align:left">“theta”</td><td style="text-align:left">threshold for being counted</td><td>0.1</td></tr>
        <tr><td>I<sub>0</sub></td><td style="text-align:left">“I nought”</td><td style="text-align:left">average input per dot</td><td>0.33</td></tr>
        <tr><td>s</td><td style="text-align:left">“s”</td><td style="text-align:left">spread of the inputs</td><td>0–1</td></tr>
        <tr><td>σ</td><td style="text-align:left">“sigma”</td><td style="text-align:left">size of the noise</td><td>0.03</td></tr>
        <tr><td>Σ</td><td style="text-align:left">“sum” (capital sigma)</td><td style="text-align:left">add up a list</td><td>—</td></tr>
      </tbody></table>
      ${NOTE(`Small σ (noise) and big Σ (sum) are the same Greek letter in two sizes, with different jobs. Annoying, but you get used to it.`)}
      <h2>Subscripts are like a spreadsheet</h2>
      <p>Think of a sheet where each <b>row</b> is a node and each <b>column</b> is a time step. x<sub>i,t</sub> is the cell in
      row i, column t. So x<sub>3,10</sub> is “node 3 at step 10”.</p>
      <h2>The sum sign Σ</h2>
      <div class="eq">Σ<sub>j=1</sub><sup>M</sup> F(x<sub>j</sub>) &nbsp; = &nbsp; F(x<sub>1</sub>) + F(x<sub>2</sub>) + … + F(x<sub>M</sub>)
        <small>Read: “for j from 1 to M, add up F of x<sub>j</sub>”. The j is just a counter; any letter would do.</small></div>
      <h2>Means and spreads: why your design keeps the total fixed</h2>
      <p>Each dot gets a position q<sub>i</sub> between −1 and +1, evenly spaced, and its input is I<sub>0</sub>(1 + s·q<sub>i</sub>).
      Move the sliders and watch the sum written out.</p>
      <div class="panel">
        <div class="controls">${slider("nm1", "number of dots N", 1, 7, 1, 4)}${slider("sm1", "spread s", 0, 1, 0.05, 0.6)}</div>
        <div id="rm1" class="readout"></div>
      </div>
      ${RULE(`The positions q always <b>add up to 0</b> (the minus side cancels the plus side). So the inputs always add up to
        N × 0.33, whatever s is. That is exactly the trick of your experiment: <b>same total contrast, different spread</b>.`)}
      ${quiz("q_sym", "Why does the total input stay the same when you change the spread s?", [
        ["Because s is always small", false, "Try s = 1: the total still does not change."],
        ["Because the positions q cancel out: as much below the mean as above it", true, "Yes. Σ q<sub>i</sub> = 0, so Σ I<sub>0</sub>(1 + s q<sub>i</sub>) = N I<sub>0</sub>."],
        ["Because the computer rescales the inputs afterwards", false, "No rescaling happens. The even spacing does it by itself."]])}`,
    setup: el => {
      const draw = () => {
        const n = val(el, "nm1"), s = val(el, "sm1"), q = O.qValues(n), I = O.inputs(n, s, 0.33);
        const sum = I.reduce((a, b) => a + b, 0);
        $(el, "rm1").innerHTML = `positions q: ${q.map(v => f2(v)).join(", ")} &nbsp; (sum of q = ${f2(Math.abs(q.reduce((a, b) => a + b, 0)))})<br>
          inputs: ${I.map(f3).join(" + ")} = <b>${f3(sum)}</b><br>
          mean input = ${f3(sum)} ÷ ${n} = <b>${f3(sum / n)}</b>`;
      };
      bindSliders(el, ["nm1", "sm1"], { sm1: f2 }, draw); draw();
    }
  });

  /* ---------- M2. Functions and slope ---------- */
  pages.push({
    id: "m_slope", part: MPART, title: "Maths 2 · Functions and their slope",
    html: () => `
      <h1>Maths 2 · Functions and their slope</h1>
      ${SHORT(`A <b>function</b> is a machine: a number goes in, a number comes out. The <b>slope</b> says how much the output
        changes when you nudge the input a little.`)}
      <h2>A function machine</h2>
      <p>The model's squashing function is F(x) = x / (1 + x) for positive x. Do one by hand: F(1) = 1 / (1 + 1) = 1/2 = 0.5.
      And F(3) = 3/4 = 0.75. Notice: the input went up by 2, but the output went up by only 0.25. That is “squashing”.</p>
      <h2>Slope = rise ÷ run</h2>
      <p>For a straight line, the slope is how far it rises for each step to the right. A curve has a different slope at each
      point: the slope of the straight <b>tangent line</b> that just touches it there.</p>
      <div class="panel">
        <div class="controls">${slider("xm2", "point x", 0, 5, 0.05, 1)}</div>
        <canvas id="pm2" class="plot"></canvas>
        <div id="rm2" class="readout"></div>
      </div>
      <p>For our F the slope has a neat formula (you do not need to derive it; the readout checks it with a tiny nudge):</p>
      <div class="eq">slope of F at x &nbsp;=&nbsp; 1 / (1 + x)²
        <small>Near 0 the slope is about 1: almost everything passes through. At x = 3 it is 1/16: changes barely pass through.</small></div>
      ${RULE(`A node at its resting level x* = A − 1 has 1 + x* = A, so the slope there is <b>1/A²</b>.
        Keep this in mind: it is where the paper's “C/A²” comes from (Maths 4).`)}
      ${quiz("q_slope", "For positive x, where is F steepest?", [
        ["Near x = 0", true, "Yes: slope 1/(1 + 0)² = 1. Small activities change easily."],
        ["Near x = 5", false, "There the slope is 1/36 ≈ 0.03. The curve is almost flat."],
        ["It has the same slope everywhere", false, "That would be a straight line. Move the slider and watch the tangent tilt."]])}`,
    setup: el => {
      const xs = range(0, 120).map(i => i * 0.05);
      const draw = () => {
        const x0 = val(el, "xm2"), y0 = O.F(x0), m = 1 / Math.pow(1 + x0, 2);
        const h = 0.001, num = (O.F(x0 + h) - O.F(x0)) / h;
        const tx = [Math.max(0, x0 - 1.5), Math.min(6, x0 + 1.5)];
        P.linePlot($(el, "pm2"), { series: [
          { x: xs, y: xs.map(O.F), color: C.blue, width: 2.5, label: "F(x)" },
          { x: tx, y: tx.map(t => y0 + m * (t - x0)), color: C.verm, width: 2, dash: [6, 4], label: "tangent line" },
          { x: [x0], y: [y0], color: C.verm, markers: true }],
          xlim: [0, 6], ylim: [0, 1.1], xlab: "x", ylab: "F(x)" });
        $(el, "rm2").innerHTML = `F(${f2(x0)}) = <b>${f3(y0)}</b>. &nbsp; Slope by formula 1/(1 + x)² = <b>${f3(m)}</b>;
          by a tiny nudge [F(x + 0.001) − F(x)] / 0.001 = ${f3(num)}.`;
      };
      bindSliders(el, ["xm2"], { xm2: f2 }, draw); draw();
    }
  });

  /* ---------- M3. Iteration and fixed points ---------- */
  pages.push({
    id: "m_fixed", part: MPART, title: "Maths 3 · Rules that repeat: fixed points",
    html: () => `
      <h1>Maths 3 · Rules that repeat: fixed points</h1>
      ${SHORT(`The model is a rule that is applied <b>again and again</b>: the output of one step is the input to the next.
        A <b>fixed point</b> is a value the rule gives back unchanged. If the rule lands there, it stays there.`)}
      <h2>An everyday example</h2>
      <p>Each day you keep half of yesterday's worry and add 1 unit of new worry: <span class="mono">w(next) = 0.5 × w + 1</span>.
      Start at 0: 0 → 1 → 1.5 → 1.75 → 1.875 → … it creeps towards <b>2</b>. Check: 0.5 × 2 + 1 = 2. The rule gives 2 back, so 2 is the fixed point.</p>
      <div class="eq">fixed point: solve x = a·x + b &nbsp;⇒&nbsp; x = b / (1 − a)
        <small>With a = 0.5 and b = 1: x = 1 / 0.5 = 2.</small></div>
      <h2>Seeing it: the cobweb picture</h2>
      <p>Draw the rule as a curve and also the diagonal line “output = input”. Fixed points are where they <b>cross</b>.
      To iterate, go up to the curve (apply the rule), then across to the diagonal (the output becomes the next input), and repeat.</p>
      <div class="panel">
        <div class="controls">${slider("am3", "a (how much is kept)", 0, 1.3, 0.05, 0.5)}${slider("bm3", "b (added each step)", 0, 1.5, 0.05, 1)}${slider("x03", "start", 0, 4, 0.1, 0)}</div>
        <div class="two"><canvas id="cw3" class="plot"></canvas><canvas id="ts3" class="plot"></canvas></div>
        <div id="rm3" class="readout"></div>
      </div>
      ${NOTE(`Try a above 1: the staircase runs away. The crossing still exists (for b &gt; 0 it is at a negative value),
        but the rule pushes you away from it. That is an <b>unstable</b> fixed point.`)}
      <h2>The node's own rule</h2>
      <p>After the dot is gone, a lone node follows x(next) = α·F(x) = α·x/(1 + x). Its fixed points solve</p>
      <div class="eq">x = αx / (1 + x) &nbsp;⇒&nbsp; either x = 0, &nbsp;or&nbsp; 1 + x = α, i.e. x = α − 1
        <small>(Divide both sides by x, then multiply both sides by (1 + x).)</small></div>
      <div class="panel">
        <div class="controls">${slider("al3", "α", 0.5, 3, 0.05, 2.2)}${slider("y03", "activity left by the push", 0.02, 3, 0.02, 0.1)}</div>
        <div class="two"><canvas id="cw3b" class="plot"></canvas><canvas id="ts3b" class="plot"></canvas></div>
      </div>
      ${RULE(`With α = 2.2, even a tiny start climbs away from 0 to α − 1 = 1.2. Zero is an unstable fixed point;
        1.2 is a stable one. Whether a fixed point attracts or repels depends on the <b>slope</b> of the rule there (next page).`)}
      ${quiz("q_fix", "What is the fixed point of x(next) = 0.8·x + 0.2?", [
        ["0.2", false, "Check: 0.8 × 0.2 + 0.2 = 0.36, not 0.2."],
        ["1", true, "Yes: 0.8 × 1 + 0.2 = 1. Or use b/(1 − a) = 0.2/0.2 = 1."],
        ["0.8", false, "Check: 0.8 × 0.8 + 0.2 = 0.84, not 0.8."]])}`,
    setup: el => {
      const drawLin = () => {
        const a = val(el, "am3"), b = val(el, "bm3"), x0 = val(el, "x03"), f = x => a * x + b, lim = [0, 4.2];
        const cw = cobwebPath(f, x0, 25), ts = iterate(f, x0, 20);
        P.linePlot($(el, "cw3"), { series: [
          { x: lim, y: lim.map(f), color: C.blue, width: 2.5, label: "rule a·x + b" },
          { x: lim, y: lim, color: C.grey, width: 1.5, dash: [5, 4], label: "output = input" },
          { x: cw.x, y: cw.y, color: C.verm, width: 1.6 }], xlim: lim, ylim: lim, xlab: "this step", ylab: "next step" });
        P.linePlot($(el, "ts3"), { series: [{ x: range(0, ts.length - 1), y: ts, color: C.verm, width: 2, markers: true }],
          xlim: [0, 20], ylim: lim, xlab: "step", ylab: "value" });
        const fp = a !== 1 ? b / (1 - a) : null;
        $(el, "rm3").innerHTML = `First steps: ${ts.slice(0, 6).map(f3).join(" → ")} … &nbsp; Fixed point b/(1 − a) = ${fp === null ? "none (a = 1)" : `<b>${f3(fp)}</b>`}` +
          (a > 1 ? " &nbsp;<span class='bad'>(unstable: a &gt; 1)</span>" : (a < 1 ? " &nbsp;<span class='ok'>(stable: a &lt; 1)</span>" : ""));
      };
      const drawNode = () => {
        const al = val(el, "al3"), y0 = val(el, "y03"), f = x => al * O.F(x), lim = [0, 3.2];
        const xs = range(0, 64).map(i => i * 0.05);
        const cw = cobwebPath(f, y0, 30), ts = iterate(f, y0, 25);
        P.linePlot($(el, "cw3b"), { series: [
          { x: xs, y: xs.map(f), color: C.blue, width: 2.5, label: "rule α·F(x)" },
          { x: lim, y: lim, color: C.grey, width: 1.5, dash: [5, 4], label: "output = input" },
          { x: cw.x, y: cw.y, color: C.verm, width: 1.6 }], xlim: lim, ylim: lim, xlab: "this step", ylab: "next step" });
        P.linePlot($(el, "ts3b"), { series: [{ x: range(0, ts.length - 1), y: ts, color: C.verm, width: 2, markers: true }],
          hlines: al > 1 ? [{ y: al - 1, label: `α − 1 = ${f2(al - 1)}`, color: C.green }] : [],
          xlim: [0, 25], ylim: lim, xlab: "step", ylab: "activity x" });
      };
      bindSliders(el, ["am3", "bm3", "x03"], { am3: f2, bm3: f2, x03: v => (+v).toFixed(1) }, drawLin);
      bindSliders(el, ["al3", "y03"], { al3: f2, y03: f2 }, drawNode);
      drawLin(); drawNode();
    }
  });

  /* ---------- M4. Multipliers and the gap equation ---------- */
  pages.push({
    id: "m_gap", part: MPART, title: "Maths 4 · Shrink or grow: multipliers",
    html: () => `
      <h1>Maths 4 · Shrink or grow: multipliers</h1>
      ${SHORT(`If a gap is <b>multiplied by the same number m</b> at every step, it shrinks when m is below 1 and grows when m is
        above 1. The whole stability story of the paper is this one idea.`)}
      <h2>Repeated multiplying</h2>
      <p>Start with a gap of 1. After one step it is m, after two m × m = m², after t steps m<sup>t</sup>.</p>
      <div class="panel">
        <div class="controls">${slider("mm4", "multiplier m", 0.3, 1.4, 0.01, 0.77)}</div>
        <canvas id="pm4" class="plot short"></canvas>
        <div id="rm4" class="readout"></div>
      </div>
      <h2>The gap between two nodes</h2>
      <p>Write the rule for node i and for node j, and subtract. The inhibition term −β·Σ F(x) is <b>the same for both</b>,
      so it <b>cancels</b>. What is left is the difference of the two F values, and simple fraction algebra gives</p>
      <div class="eq">F(a) − F(b) = a/(1+a) − b/(1+b) = (a − b) / [(1 + a)(1 + b)]
        <small>Put both fractions over the common bottom (1 + a)(1 + b); the top becomes a(1 + b) − b(1 + a) = a − b.</small></div>
      <p>So, once the dots are gone, the gap d = x<sub>i</sub> − x<sub>j</sub> obeys the paper's gap equation (Section 2, “Why a stable state can lose an item”):</p>
      <div class="eq">d(next) = gain × d, &nbsp;&nbsp; gain = C / [(1 + x<sub>i</sub>)(1 + x<sub>j</sub>)]
        <small>While the dots are on, the difference in their inputs is added too.</small></div>
      <div class="panel">
        <div class="controls">${slider("xi4", "activity of node i", 0, 2, 0.01, 0.75)}${slider("xj4", "activity of node j", 0, 2, 0.01, 0.75)}
          ${select("b4m", "inhibition β", [[0.13, "0.13"], [0.15, "0.15"], [0.17, "0.17"]], 0.15)}</div>
        <div class="row">Equal nodes at rest: <button class="small-btn" data-k="4">4 nodes</button><button class="small-btn" data-k="5">5 nodes</button>
          <button class="small-btn" data-low="1">both still low (0.2)</button></div>
        <div id="rg4" class="readout"></div>
      </div>
      ${RULE(`When both nodes rest at x* = A − 1, the bottom is A × A, so the gain is <b>C/A²</b>: the paper's “shrink factor”.
        But when activities are <b>low</b> — at the start of a display, or for a faint dot — the bottom is small and the gain is
        <b>above 1</b>: gaps <b>grow</b>. That is why a big early spread can knock a dot out even when the resting state is stable.`)}
      ${quiz("q_gap", "Two nodes both at activity 0.2, with C = 2.35. What happens to a small gap between them?", [
        ["It shrinks: gain = 0.2", false, "Compute 2.35 / (1.2 × 1.2)."],
        ["It grows: gain ≈ 1.63", true, "Yes: 2.35 / 1.44 ≈ 1.63, so differences are magnified while activity is low."],
        ["It stays the same: gain = 1", false, "Compute 2.35 / (1.2 × 1.2)."]])}`,
    setup: el => {
      const drawM = () => {
        const m = val(el, "mm4"), t = range(0, 20), d = t.map(k => Math.pow(m, k));
        P.linePlot($(el, "pm4"), { series: [{ x: t, y: d, color: m < 1 ? C.green : C.verm, width: 2.5, markers: true }],
          hlines: [{ y: 1, label: "starting gap" }], ylim: [0, Math.min(Math.max(...d) * 1.05, 6)], xlab: "step t", ylab: "gap = mᵗ" });
        const txt = m < 1 ? `halves every <b>${(Math.log(0.5) / Math.log(m)).toFixed(1)}</b> steps` :
          (m > 1 ? `doubles every <b>${(Math.log(2) / Math.log(m)).toFixed(1)}</b> steps` : "never changes");
        $(el, "rm4").innerHTML = `m = ${f2(m)}: the gap ${txt}. After 20 steps it is ${f3(Math.pow(m, 20))} of its start.`;
      };
      const drawG = () => {
        const xi = val(el, "xi4"), xj = val(el, "xj4"), b = val(el, "b4m"), Cc = 2.2 + b, g = Cc / ((1 + xi) * (1 + xj));
        $(el, "rg4").innerHTML = `C = 2.2 + ${b} = ${f2(Cc)}. &nbsp; gain = ${f2(Cc)} / (${f2(1 + xi)} × ${f2(1 + xj)}) = <span class="big ${g < 1 ? "ok" : "bad"}">${f3(g)}</span>
          → the gap ${g < 1 ? `shrinks (halves every ${(Math.log(0.5) / Math.log(g)).toFixed(1)} steps)` : "grows"}.`;
      };
      bindSliders(el, ["mm4"], { mm4: f2 }, drawM);
      bindSliders(el, ["xi4", "xj4"], { xi4: f2, xj4: f2 }, drawG);
      $(el, "b4m").addEventListener("change", drawG);
      const setBoth = v => { ["xi4", "xj4"].forEach(id => { $(el, id).value = v; $(el, id + "-v").textContent = f2(v); }); drawG(); };
      el.querySelectorAll("[data-k]").forEach(btn => btn.addEventListener("click", () => setBoth(O.A(2.2, val(el, "b4m"), +btn.dataset.k) - 1)));
      el.querySelector("[data-low]").addEventListener("click", () => setBoth(0.2));
      drawM(); drawG();
    }
  });

  /* ---------- M5. Chance ---------- */
  pages.push({
    id: "m_chance", part: MPART, title: "Maths 5 · Chance: noise and many trials",
    html: () => `
      <h1>Maths 5 · Chance: noise and many trials</h1>
      ${SHORT(`Noise is a random number added at each step. Because of it we can only say how <b>often</b> the model is right,
        and our estimate of “how often” is itself a little uncertain. More trials, less uncertainty.`)}
      <h2>The normal (bell-shaped) distribution</h2>
      <p>Z is a random number from the standard normal distribution: on average 0, usually between −2 and +2.
      The model adds σ·Z, so σ sets the <b>size</b> of the wobble (its standard deviation). About <b>68%</b> of draws fall within
      ±σ and about <b>95%</b> within ±2σ.</p>
      <div class="panel">
        <div class="controls">${slider("sm5", "noise size σ", 0.01, 0.08, 0.005, 0.03)}</div>
        <div class="row"><button class="small-btn" id="dz5">Draw 5,000 values of σ·Z</button></div>
        <canvas id="hz5" class="plot short"></canvas><div id="rz5" class="readout"></div>
      </div>
      <h2>Probability as a long-run proportion</h2>
      <p>“The model is right with probability 0.5” means: over many trials, about half are right. With n trials we
      <i>estimate</i> it as (number right) ÷ n. Run the same imaginary observer many times and the estimates scatter around the truth.
      Their typical scatter is the <b>standard error</b>:</p>
      <div class="eq">SE = √( p (1 − p) / n )
        <small>With p = 0.5: 500 trials give SE ≈ 0.022; 5,000 trials give SE ≈ 0.007. These are the numbers in the paper's noise section.</small></div>
      <div class="panel">
        <div class="controls">${slider("pm5", "true accuracy p", 0.05, 0.95, 0.05, 0.5)}
          ${select("nm5", "trials per estimate n", [[50, "50"], [500, "500"], [5000, "5,000"]], 500)}</div>
        <div class="row"><button class="small-btn" id="go5m">Estimate p 30 times</button></div>
        <canvas id="pe5" class="plot short"></canvas><div id="re5" class="readout"></div>
      </div>
      <h2>One more tool: log scales</h2>
      <p>When numbers run from 5 to 140, a normal axis squashes the small ones together. A <b>log scale</b> gives each
      <b>doubling</b> the same space: 5 → 10 → 20 → 40 are equally far apart. You will meet one on the background-noise page.</p>
      ${quiz("q_chance", "Going from 500 to 5,000 trials makes the standard error…", [
        ["10 times smaller", false, "The SE has a square root: √10 ≈ 3.2, not 10."],
        ["about 3 times smaller", true, "Yes: n is 10 times larger, so SE shrinks by √10 ≈ 3.2 (0.022 → 0.007)."],
        ["unchanged", false, "Run the estimator above with 500 and then 5,000 trials and compare the scatter."]])}`,
    setup: el => {
      const drawZ = () => {
        const sg = val(el, "sm5"), rng = O.makeRng(Date.now() % 100000), n = 5000;
        const vals = range(1, n).map(() => sg * rng.normal());
        const nb = 33, w = sg / 4, lo = -4 * sg - w / 2, counts = new Array(nb).fill(0);
        vals.forEach(v => { const k = Math.floor((v - lo) / w); if (k >= 0 && k < nb) counts[k]++; });
        const centres = range(0, nb - 1).map(k => lo + (k + 0.5) * w);
        const lab = { 0: "−4σ", 8: "−2σ", 12: "−σ", 16: "0", 20: "+σ", 24: "+2σ", 32: "+4σ" };
        P.barPlot($(el, "hz5"), { labels: range(0, nb - 1).map(k => lab[k] || ""), values: counts.map(c => c / n),
          colors: centres.map(c => Math.abs(c) <= sg ? C.blue : C.sky), xlab: `value of σ·Z, here σ = ${f3(sg)} (dark bars: within ±σ)`, ylab: "proportion" });
        const within = vals.filter(v => Math.abs(v) <= sg).length / n, within2 = vals.filter(v => Math.abs(v) <= 2 * sg).length / n;
        $(el, "rz5").innerHTML = `Within ±σ: <b>${pct(within)}</b>; within ±2σ: <b>${pct(within2)}</b>.`;
      };
      const drawE = () => {
        const p = val(el, "pm5"), n = val(el, "nm5"), rng = O.makeRng(Date.now() % 100000);
        const est = range(1, 30).map(() => { let c = 0; for (let k = 0; k < n; k++) if (rng.uniform() < p) c++; return c / n; });
        P.linePlot($(el, "pe5"), { series: [{ x: range(1, 30), y: est, color: C.blue, line: false, markers: true }],
          hlines: [{ y: p, label: `true p = ${f2(p)}`, color: C.verm }], ylim: [Math.max(0, p - 0.25), Math.min(1, p + 0.25)], xlab: "repeat number", ylab: "estimated p" });
        const mean = est.reduce((a, b) => a + b, 0) / 30, sd = Math.sqrt(est.reduce((a, b) => a + (b - mean) ** 2, 0) / 29);
        $(el, "re5").innerHTML = `Scatter of the 30 estimates (SD): <b>${f3(sd)}</b>. &nbsp; Formula √(p(1 − p)/n) = <b>${f3(Math.sqrt(p * (1 - p) / n))}</b>.`;
      };
      bindSliders(el, ["sm5"], { sm5: f3 }, drawZ);
      bindSliders(el, ["pm5"], { pm5: f2 }, () => {});
      $(el, "dz5").addEventListener("click", drawZ);
      $(el, "go5m").addEventListener("click", drawE);
      $(el, "nm5").addEventListener("change", drawE);
      drawZ();
    }
  });

  /* ---------- 1. Big picture ---------- */
  pages.push({
    id: "picture", part: "Part 1 · The idea", title: "The big picture: one dot, one node",
    html: () => `
      <h1>The big picture: one dot, one node</h1>
      <p>In your experiment a person sees a few grey dots for a moment and says how many there were.
      The model imagines that <b>each dot switches on its own little unit</b> in the brain, called a <b>node</b>.
      The number of nodes that are still “on” a little later is the count.</p>
      ${schematic}
      <p>Each node does three things at every time step:</p>
      <ol>
        <li><b style="color:${C.green}">Keeps itself going</b> (self-excitation, strength α). Like a little echo.</li>
        <li><b style="color:${C.verm}">Gets pushed down by everybody</b> (inhibition, strength β), in proportion to the total activity of all nodes.</li>
        <li>While the dots are on the screen, it also gets <b>input</b> from its own dot. A darker (higher-contrast) dot gives more input.</li>
      </ol>
      ${RULE(`This is a <b>competition</b>. Every node wants to stay on, but every active node makes life harder for the others.
        A strong node survives easily. A weak node may be pushed below the line and drop out — and then the count is one too small.`)}
      <p>Your question in one sentence: <i>if the total contrast stays the same, but the dots differ from each other,
      does the weakest dot drop out?</i> The next pages build this up step by step.</p>
      ${quiz("q_picture", "In this model, what is the “count”?", [
        ["The total brightness of the screen", false, "That would be a pooled sum. The model counts <i>items</i>: nodes that stay on."],
        ["The number of nodes still above a threshold after the dots disappear", true, "Right — each surviving node is one counted item."],
        ["The number of dots the experimenter showed", false, "That is the true answer. The model's count can be smaller (or, rarely, larger)."]])}`,
    setup: () => {}
  });

  /* ---------- 2. One node ---------- */
  pages.push({
    id: "onenode", part: "Part 1 · The idea", title: "One node on its own",
    html: () => `
      <h1>One node on its own</h1>
      <h2>Step A: the squashing function F</h2>
      <p>A node's activity is a number <i>x</i>. Before a node passes its activity on, it goes through
      a “squashing” function:</p>
      <div class="eq">F(x) = x / (1 + x) &nbsp; if x &gt; 0, &nbsp; and F(x) = 0 otherwise
        <small>Negative activity sends nothing. Big activity is squashed: F never reaches 1.</small></div>
      <div class="panel"><canvas id="fplot" class="plot short"></canvas>
        <div class="readout" id="fread"></div></div>
      ${REMIND("m_slope", "Maths 2 · functions and their slope")}
      <h2>Step B: a node that excites itself</h2>
      <p>Give the node a short push (the dot is on for the first <b>5 steps</b>, shaded grey), then take the push away.
      Each step the node gets back α × F(its own activity).</p>
      <div class="eq">x(next) = α · F(x(now)) + push</div>
      ${DO(`Guess first: with α = 2.2, does the node stay on after the push ends? Then move the sliders.`)}
      <div class="panel">
        <div class="controls">
          ${slider("a1", "self-excitation α", 0.5, 3, 0.05, 2.2)}
          ${slider("p1", "push size (input)", 0.02, 0.8, 0.01, 0.33)}
        </div>
        <canvas id="nplot" class="plot"></canvas>
        <div class="readout" id="nread"></div>
      </div>
      ${RULE(`If α &gt; 1 the node <b>holds itself on</b> after the dot is gone, and settles at <b>x* = α − 1</b>
        whatever the push size. That is a tiny memory. If α &lt; 1 it fades back to 0.`)}
      ${REMIND("m_fixed", "Maths 3 · fixed points and the cobweb picture")}
      ${quiz("q_onenode", "With α = 2.2 and no competitors, where does a node settle?", [
        ["At 0", false, "That happens only when α &lt; 1. Try α = 0.8 to see it."],
        ["At 1.2", true, "Yes. x* = α − 1 = 2.2 − 1 = 1.2. Check on the plot: the line levels off at 1.2."],
        ["It depends on the push size", false, "Move the push slider: the end value does not change, only how fast it gets there."]])}`,
    setup: el => {
      const xs = range(0, 140).map(i => -1 + i * 0.05);
      P.linePlot($(el, "fplot"), { series: [{ x: xs, y: xs.map(O.F), color: C.blue, width: 2.5, label: "F(x)" }],
        hlines: [{ y: 1, label: "never reaches 1" }], legend: false, xlab: "activity x", ylab: "F(x)", ylim: [-0.05, 1.08] });
      $(el, "fread").innerHTML = `F(1) = ${f2(O.F(1))}, &nbsp; F(3) = ${f2(O.F(3))}, &nbsp; F(9) = ${f2(O.F(9))}, &nbsp; F(−2) = 0`;
      const draw = () => {
        const a = val(el, "a1"), push = val(el, "p1");
        const r = O.runTrial({ alpha: a, beta: 0, n: 1, M: 1, drive: [push], keepHistory: true });
        const ser = [{ x: range(0, 50), y: r.history.map(h => h[0]), color: C.blue, width: 2.5 }];
        const hl = [{ y: 0.1, label: "θ = 0.1 (counted if above)", color: C.verm }];
        if (a > 1) hl.push({ y: a - 1, label: `x* = α − 1 = ${f2(a - 1)}`, color: C.green });
        P.linePlot($(el, "nplot"), { series: ser, hlines: hl, shade: [0, 5], xlab: "time step", ylab: "activity x", ylim: [-0.05, Math.max(2.1, a - 0.8)] });
        const end = r.final[0];
        $(el, "nread").innerHTML = `After 50 steps: x = <b>${f3(end)}</b> → ${end > 0.1 ? "<span class='ok'>still on (counted)</span>" : "<span class='bad'>off (not counted)</span>"}`;
      };
      bindSliders(el, ["a1", "p1"], { a1: f2, p1: f2 }, draw); draw();
    }
  });

  /* ---------- 3. Two nodes ---------- */
  pages.push({
    id: "twonodes", part: "Part 1 · The idea", title: "Two nodes compete",
    html: () => `
      <h1>Two nodes compete</h1>
      <p>Now add inhibition. Each node is pushed down by β times the <i>total</i> squashed activity of all nodes
      (including itself). To keep the self-echo the same as before, the self term becomes C = α + β.</p>
      <div class="eq">x<sub>i</sub>(next) = C · F(x<sub>i</sub>) − β · [F(x<sub>1</sub>) + F(x<sub>2</sub>) + …] + input<sub>i</sub>
        <small>This is the paper's update rule (Eq. 2 in Section 2), without noise for now. α = 2.2 is fixed from here on.</small></div>
      ${REMIND("m_symbols", "Maths 1 · subscripts and the sum sign")}
      <p>The two dots have the same <i>average</i> input (0.33). The <b>spread</b> <i>s</i> makes one dot weaker and one
      stronger: inputs are 0.33 × (1 − s) and 0.33 × (1 + s).</p>
      ${DO(`Start with s = 0 (equal dots). Then slowly raise s. Watch the vermilion (weak) line after the grey zone.`)}
      <div class="panel">
        <div class="controls">
          ${slider("s2", "spread s", 0, 0.99, 0.01, 0)}
          ${slider("b2", "inhibition β", 0.05, 0.35, 0.01, 0.15)}
        </div>
        <canvas id="tplot" class="plot"></canvas>
        <div class="readout" id="tread"></div>
      </div>
      ${RULE(`With equal dots, both settle at the same level. With a big enough spread, the weak node is
        <b>driven below threshold after the dots are gone</b> — the strong node keeps inhibiting it,
        and it no longer has input to fight back. The loss happens in the <i>delay</i>, not on the screen.`)}
      ${quiz("q_two", "What does raising β (inhibition) do to the weak node?", [
        ["Helps it: inhibition calms everything down", false, "Inhibition pushes <i>all</i> nodes down, and the weak one is closest to the line. Try β = 0.30 with s = 0.8."],
        ["Makes it easier to lose: it drops out at a smaller spread", true, "Yes. Stronger competition means less room for unevenness."],
        ["Nothing, β only matters for the strong node", false, "β pushes on every node. Move the β slider with s = 0.85 and watch the weak line."]])}`,
    setup: el => {
      const draw = () => {
        const s = val(el, "s2"), b = val(el, "b2");
        const r = O.runTrial({ beta: b, n: 2, s, keepHistory: true });
        P.linePlot($(el, "tplot"), { series: traceSeries(r, 2), shade: [0, 5],
          hlines: [{ y: 0.1, label: "θ = 0.1", color: C.verm }], xlab: "time step", ylab: "activity x" });
        const inp = r.drive.map(f3).join(" and ");
        $(el, "tread").innerHTML = `Inputs: ${inp}. &nbsp; Count after 50 steps: <span class="big ${r.count === 2 ? "ok" : "bad"}">${r.count}</span> of 2`;
      };
      bindSliders(el, ["s2", "b2"], { s2: f2, b2: f2 }, draw); draw();
    }
  });

  /* ---------- 4. Full network ---------- */
  pages.push({
    id: "network", part: "Part 2 · Counting", title: "The counting network",
    html: () => `
      <h1>The counting network</h1>
      <p>The full model has <b>70 nodes</b>. Only N of them get a dot; the rest are <b>background nodes</b> that start at 0.
      The N inputs are spread evenly from weakest to strongest:</p>
      <div class="eq">input<sub>i</sub> = 0.33 × (1 + s · q<sub>i</sub>), &nbsp; q evenly spaced from −1 to +1
        <small>For N = 4 and s = 0.6, the inputs are 0.132, 0.264, 0.396, 0.528. Their mean is still 0.33.</small></div>
      ${REMIND("m_symbols", "Maths 1 · why the mean stays at 0.33")}
      <div class="panel">
        <div class="controls">
          ${slider("n4", "number of dots N", 1, 7, 1, 4)}
          ${slider("s4", "spread s", 0, 1, 0.01, 0.6)}
          ${select("b4", "inhibition β", [[0.13, "0.13 (weaker)"], [0.15, "0.15 (paper default)"], [0.17, "0.17 (stronger)"]], 0.15)}
        </div>
        <div class="row">Try:
          <button class="small-btn" data-ex="4,0.65">N=4, s=0.65</button>
          <button class="small-btn" data-ex="4,0.69">N=4, s=0.69</button>
          <button class="small-btn" data-ex="5,0.30">N=5, s=0.30 (small spread)</button>
          <button class="small-btn" data-ex="5,0.60">N=5, s=0.60 (large spread)</button></div>
        <div class="two">
          <div><canvas id="ntr" class="plot"></canvas></div>
          <div><canvas id="nbar" class="plot"></canvas></div>
        </div>
        <div class="readout" id="nrd"></div>
      </div>
      ${RULE(`With 4 dots at β = 0.15: s = 0.65 keeps all four, s = 0.69 loses the weakest. Somewhere in between is the
        <b>edge</b> (the paper calls it the <b>first-loss spread</b>): 0.672. The next page finds the edge for every N.`)}
      ${NOTE(`There is no noise yet, so the same settings always give the same answer. Noise comes in Part 3.`)}
      ${quiz("q_net", "With N = 4, β = 0.15 and no noise, which dot drops out first as you raise s?", [
        ["The strongest", false, "The strongest has the most input and the most self-echo. Look at the vermilion bar at s = 0.69."],
        ["The weakest", true, "Yes — dot 1 (vermilion) always goes first."],
        ["A random one", false, "Without noise nothing is random: the same settings always give the same result."]])}`,
    setup: el => {
      const draw = () => {
        const n = val(el, "n4"), s = val(el, "s4"), b = val(el, "b4");
        const r = O.runTrial({ beta: b, n, s, keepHistory: true });
        P.linePlot($(el, "ntr"), { series: traceSeries(r, n), shade: [0, 5], legend: n <= 4,
          hlines: [{ y: 0.1, label: "θ", color: C.verm }], xlab: "time step", ylab: "activity x" });
        const fin = r.final.slice(0, n);
        P.barPlot($(el, "nbar"), { labels: range(1, n).map(String), values: fin.map(v => Math.max(v, 0)),
          colors: fin.map(v => v > 0.1 ? C.blue : C.verm), xlab: "dot (1 = weakest)", ylab: "activity at step 50",
          valueLabels: fin.map(v => v > 0.1 ? f2(v) : "off"), ylim: [0, Math.max(1.4, ...fin) * 1.12] });
        $(el, "nrd").innerHTML = `Inputs: ${r.drive.map(f3).join(", ")}<br>Count: <span class="big ${r.count === n ? "ok" : "bad"}">${r.count}</span> of ${n}` +
          (r.count < n ? " &nbsp;— the weakest dot was lost." : "");
      };
      bindSliders(el, ["n4", "s4"], { s4: f2 }, draw);
      $(el, "b4").addEventListener("change", draw);
      el.querySelectorAll("[data-ex]").forEach(b => b.addEventListener("click", () => {
        const [n, s] = b.dataset.ex.split(",");
        $(el, "n4").value = n; $(el, "s4").value = s; $(el, "b4").value = 0.15;
        $(el, "n4-v").textContent = n; $(el, "s4-v").textContent = f2(s); draw();
      }));
      draw();
    }
  });

  /* ---------- 5. The edge ---------- */
  pages.push({
    id: "edge", part: "Part 2 · Counting", title: "How much unevenness can it take?",
    html: () => `
      <h1>How much unevenness can it take?</h1>
      <p>For each N, the computer raises the spread in tiny steps until the count first goes wrong, then
      zooms in (bisection, like guessing a number with “higher / lower”). That spread is the <b>edge</b>.</p>
      ${DO(`Before you press the button, guess: does the edge go <i>up</i> or <i>down</i> as N grows?`)}
      <div class="panel">
        <div class="row">${select("b5", "inhibition β", [[0.13, "0.13"], [0.15, "0.15"], [0.17, "0.17"]], 0.15)}
          <button class="small-btn" id="go5">Find the edges for N = 2 to 6</button></div>
        <canvas id="eplot" class="plot"></canvas>
        <div id="etab"></div>
      </div>
      ${RULE(`The dashed lines are your experiment's two mixtures: <b>small spread</b> (contrasts .35–.65, s = 0.3) and
        <b>large spread</b> (.2–.8, s = 0.6). A condition <i>below</i> the edge keeps every dot; <i>above</i> it loses one.
        At β = 0.15: 4 dots at large spread are just inside (0.6 &lt; 0.672); 5 dots at large spread are outside (0.6 &gt; 0.447).`)}
      ${quiz("q_edge", "At β = 0.15 and no noise, what happens to 5 dots at large spread (s = 0.6)?", [
        ["All 5 are kept", false, "The edge for N = 5 is 0.447, and 0.6 is beyond it."],
        ["One dot is lost", true, "Yes: 0.6 &gt; 0.447, so the weakest drops out even without noise."],
        ["Can't tell without noise", false, "Without noise the answer is fixed — and you can check it on the previous page (N=5, s=0.60)."]])}`,
    setup: el => {
      const run = () => {
        const b = val(el, "b5"), Ns = [2, 3, 4, 5, 6];
        const edges = Ns.map(n => O.boundary({ beta: b, n }));
        const ys = edges.map(e => e === null ? 0 : e);
        P.linePlot($(el, "eplot"), { series: [{ x: Ns, y: ys, color: C.blue, width: 2.5, markers: true, label: `edge at β = ${b}` }],
          hlines: [{ y: 0.6, label: "large spread (s = 0.6)", color: C.verm }, { y: 0.3, label: "small spread (s = 0.3)", color: C.green }],
          xlab: "number of dots N", ylab: "first-loss spread", ylim: [0, 1.02], xticks: Ns, xlim: [1.7, 6.3] });
        $(el, "etab").innerHTML = `<table class="t"><thead><tr><th>N</th>${Ns.map(n => `<th>${n}</th>`).join("")}</tr></thead>
          <tbody><tr><td>edge</td>${edges.map(e => `<td>${e === null ? "—" : f3(e)}</td>`).join("")}</tr>
          <tr><td>small spread kept?</td>${edges.map(e => `<td>${e !== null && 0.3 < e ? "yes" : "no"}</td>`).join("")}</tr>
          <tr><td>large spread kept?</td>${edges.map(e => `<td>${e !== null && 0.6 < e ? "yes" : "no"}</td>`).join("")}</tr></tbody></table>
          <p style="font-size:15px;color:#5d5d5d">Paper (β = 0.15): 0.888, 0.791, 0.672, 0.447, 0.006.</p>`;
      };
      $(el, "go5").addEventListener("click", run);
      $(el, "b5").addEventListener("change", run);
    }
  });

  /* ---------- 6. Stable is not safe ---------- */
  pages.push({
    id: "stable", part: "Part 2 · Counting", title: "Stable is not the same as safe",
    html: () => `
      <h1>Stable is not the same as safe</h1>
      <p>Imagine all k nodes sitting exactly equal at their end level. Two questions:</p>
      <ol><li>What is that level? &nbsp; <b>x* = A − 1</b>, where <b>A = α − (k − 1)β</b>.</li>
        <li>If one node is nudged a tiny bit away from the others, does the nudge <b>shrink</b> or <b>grow</b>?
          Each step multiplies the difference by <b>C / A²</b> (with C = α + β).</li></ol>
      ${REMIND("m_gap", "Maths 4 · multipliers")}
      ${RULE(`If C / A² is <b>below 1</b>, small differences shrink: the equal state is <b>stable</b>.
        The largest k for which this holds is the <b>capacity</b>: K = 1 + (α − √C) / β.`)}
      <div class="panel">
        <div class="controls">${slider("b6", "inhibition β", 0.10, 0.20, 0.005, 0.15)}</div>
        <div id="stab"></div>
      </div>
      <h2>So why does 5 lose a dot when it is stable?</h2>
      <p>At β = 0.15, five equal nodes are stable (C/A² = 0.918, below 1), yet the edge for N = 5 was only 0.447.
      Stability only describes <b>tiny nudges near the end state</b>. Your dots are not tiny nudges: a large spread is a
      <b>big</b> difference, and it is created <b>at the start</b>, while activities are still low.</p>
      ${REMIND("m_gap", "Maths 4 · the gap equation: why low activity makes gaps grow")}
      ${NOTE(`Picture a marble in a bowl. The bottom is stable: nudge the marble and it rolls back. But throw it in hard
        from the side and it can fly out. “Stable” is about the bottom of the bowl, not about how the marble arrives.`)}
      ${quiz("q_stable", "C/A² for 5 nodes (β = 0.15) is 0.918, just below 1. What does that tell you?", [
        ["Five equal nodes are stable, but differences shrink only slowly", true, "Yes. Close to 1 means slow correction, so there is little room for big differences."],
        ["Five nodes can never be kept", false, "They can: with s = 0 (uniform) all five survive without noise."],
        ["Any spread will be corrected", false, "Only small nudges near the end state. A big early spread can still knock one out."]])}`,
    setup: el => {
      const draw = () => {
        const b = val(el, "b6"), a = 2.2, Cc = a + b;
        const rows = range(1, 7).map(k => {
          const A = O.A(a, b, k), x = A - 1, m = k === 1 ? null : Cc / (A * A);
          return `<tr><td>${k}</td><td>${f3(A)}</td><td>${f3(x)}</td><td>${m === null ? "—" : f3(m)}</td>
            <td>${m === null ? "no differences" : (m < 1 ? "<span class='ok'>yes</span>" : "<span class='bad'>no</span>")}</td></tr>`;
        }).join("");
        $(el, "stab").innerHTML = `<p>Capacity K = <b>${f2(O.capacity(a, b))}</b> &nbsp; (paper: 6.18, 5.45, 4.89 for β = .13, .15, .17)</p>
          <table class="t"><thead><tr><th>k equal nodes</th><th>A</th><th>level x*</th><th>shrink factor C/A²</th><th>stable?</th></tr></thead><tbody>${rows}</tbody></table>`;
      };
      bindSliders(el, ["b6"], { b6: f3 }, draw); draw();
    }
  });

  /* ---------- 7. Noise ---------- */
  pages.push({
    id: "noise", part: "Part 3 · Noise", title: "Adding noise: many trials",
    html: () => `
      <h1>Adding noise: many trials</h1>
      <p>Real neurons are noisy. The model adds a small random wobble σ·Z to <b>every node at every step</b>
      (Z is a standard normal random number; σ = 0.03 in the paper).
      ${REMIND("m_chance", "Maths 5 · noise, probability and standard error")} Now the same settings can give different counts
      on different trials, so we run <b>many trials</b> and report the <b>proportion correct</b>.</p>
      ${DO(`Press “paper case” and then “Run”. Guess first: 4 dots, large spread was <i>inside</i> the edge without noise.
        Will accuracy be near 100%?`)}
      <div class="panel">
        <div class="controls">
          ${slider("n7", "number of dots N", 1, 7, 1, 4)}
          ${slider("s7", "spread s", 0, 1, 0.05, 0.6)}
          ${select("b7", "inhibition β", [[0.13, "0.13"], [0.15, "0.15"], [0.17, "0.17"]], 0.15)}
          ${slider("g7", "noise σ", 0, 0.08, 0.005, 0.03)}
          ${select("k7", "trials", [[500, "500 (quick)"], [2000, "2,000"], [5000, "5,000 (as paper)"]], 500)}
        </div>
        <div class="row"><button class="small-btn" id="pc7">paper case (N=4, s=0.6, β=0.15, σ=0.03)</button>
          <button class="small-btn" id="go7">Run</button></div>
        <div class="two"><div><canvas id="h7" class="plot"></canvas></div><div id="r7" class="readout"></div></div>
      </div>
      ${RULE(`The paper's case gives about <b>half</b> correct (paper: .485 with 5,000 trials), and almost every error is
        a <b>one-dot undercount</b> with the <b>weakest dot missing</b>. Your numbers will differ by a percent or two
        from run to run — that is simulation noise, not a mistake.`)}
      ${quiz("q_noise", "Why do we now need many trials?", [
        ["Because the computer is slow", false, "It is fast. The reason is the randomness."],
        ["Because with noise, the same settings can give different counts", true, "Yes, so we estimate a probability, like a person's accuracy over many trials."],
        ["Because the edge changes every trial", false, "The deterministic edge is fixed. What varies is each noisy trial's path."]])}`,
    setup: el => {
      const run = () => {
        const n = val(el, "n7"), s = val(el, "s7"), b = val(el, "b7"), g = val(el, "g7"), k = val(el, "k7");
        const r = O.runMany({ n, s, beta: b, sigma: g }, k, 2024);
        const errs = range(-3, 2);
        const counts = errs.map(e => (r.signed[e] || 0) / k);
        P.barPlot($(el, "h7"), { labels: errs.map(e => (e > 0 ? "+" : "") + e), values: counts,
          colors: errs.map(e => e === 0 ? C.green : (e < 0 ? C.verm : C.orange)), ylim: [0, 1],
          valueLabels: counts.map(v => v > 0 ? (100 * v).toFixed(0) + "%" : ""), xlab: "error = count − N", ylab: "proportion of trials" });
        const under = Object.entries(r.signed).filter(([e]) => +e < 0).reduce((a, [, c]) => a + c, 0);
        $(el, "r7").innerHTML = `Proportion correct:<br><span class="big">${pct(r.accuracy)}</span><br>
          ${r.correct} of ${k} trials.<br>Undercounts: ${under}. Overcounts: ${r.errors - under}.<br>
          ${r.errors ? `On ${pct(r.weakestMissingOnError / r.errors)} of errors the <b>weakest</b> dot was missing.` : ""}`;
      };
      bindSliders(el, ["n7", "s7", "g7"], { s7: f2, g7: f3 }, () => {});
      $(el, "go7").addEventListener("click", run);
      $(el, "pc7").addEventListener("click", () => {
        [["n7", 4], ["s7", 0.6], ["g7", 0.03]].forEach(([id, v]) => { $(el, id).value = v; $(el, id + "-v").textContent = id === "g7" ? f3(v) : (id === "s7" ? f2(v) : v); });
        $(el, "b7").value = 0.15; run();
      });
    }
  });

  /* ---------- 8. Background and timing ---------- */
  pages.push({
    id: "background", part: "Part 3 · Noise", title: "Where does the noise hurt?",
    html: () => `
      <h1>Where does the noise hurt?</h1>
      <p>Surprise from the paper: most of the damage comes from the <b>66 background nodes</b> that never got a dot,
      and it happens <b>while the dots are on the screen</b> (the first 5 steps).</p>
      <p>Why? At step 1 each empty node is just its noise σZ. About half of them are slightly above 0, so they send a
      little activity. Each is tiny, but 66 of them together add about <b>0.114</b> of extra inhibition at step 2 —
      almost as much as the weakest dot's input (<b>0.132</b>). The weak dot is pushed down just when it is trying to grow.</p>
      ${DO(`Keep N = 4, s = 0.6. Switch background noise off and run. Then try “pulse only” and “delay only”.
        Then press the sweep button.`)}
      <div class="panel">
        <div class="controls">
          ${check("bg8", "background nodes are noisy", true)}
          ${select("w8", "noise is on during", [["all", "all 50 steps"], ["pulse", "only the first 5 steps (dots on)"], ["delay", "only steps 6–50 (dots gone)"]], "all")}
          ${slider("m8", "total nodes M (targets + background)", 5, 140, 5, 70)}
        </div>
        <div class="row"><button class="small-btn" id="go8">Run 2,000 trials</button>
          <button class="small-btn" id="sw8">Sweep M = 5 … 140</button></div>
        <div class="two"><div id="r8" class="readout"></div><div><canvas id="p8" class="plot short"></canvas></div></div>
      </div>
      ${REMIND("m_chance", "Maths 5 · log scales (bottom of the page)")}
      ${NOTE(`Paper, Table 2 (N = 4, large spread): all nodes noisy .488; targets only .927; pulse only .499; delay only 1.000.`)}
      ${box("rule", "HONEST LIMITATION", `The answer depends on <b>how many</b> noisy background nodes the model has
        — a number nobody has measured. With M = 20 the same display is about 86% correct; with M = 140 about 6%.
        So treat the exact percentages as properties of the model's set-up. The robust predictions are the <b>pattern</b>:
        large spread hurts more at 4–5 dots than at 3, and errors are undercounts of the faintest dot.`)}
      ${quiz("q_bg", "For 4 dots at large spread, what does the paper's Table 2 show?", [
        ["Noise during the display (first 5 steps) does most of the damage", true, "Yes: pulse-only noise gives about 50%, the same as noise everywhere. Delay-only noise gives 100%."],
        ["Noise during the delay (after the dots go) does most of the damage", false, "Try “only steps 6–50”: accuracy is 100%. The harm comes earlier."],
        ["Adding more background nodes makes counting better", false, "The other way round: more noisy background nodes, more early inhibition, lower accuracy. Try the sweep."]])}`,
    setup: el => {
      const opts = () => ({ n: 4, s: 0.6, beta: 0.15, sigma: 0.03, backgroundNoise: $(el, "bg8").checked, noiseWindow: $(el, "w8").value });
      const run = () => {
        const M = val(el, "m8"), r = O.runMany(Object.assign(opts(), { M }), 2000, 77);
        $(el, "r8").innerHTML = `N = 4, s = 0.6, M = ${M}:<br><span class="big">${pct(r.accuracy)}</span> correct`;
      };
      bindSliders(el, ["m8"], {}, () => {});
      $(el, "go8").addEventListener("click", run);
      $(el, "sw8").addEventListener("click", () => {
        const Ms = [5, 10, 20, 40, 70, 140];
        const acc = Ms.map(M => O.runMany(Object.assign(opts(), { M }), 1000, 99).accuracy);
        P.linePlot($(el, "p8"), { series: [{ x: Ms.map(m => Math.log10(m)), y: acc, color: C.blue, width: 2.5, markers: true }],
          xticks: Ms.map(m => Math.log10(m)), xtickLabels: Ms.map(String), xlim: [0.6, 2.25], xlab: "total nodes M (log scale)", ylab: "proportion correct", ylim: [0, 1.02] });
        $(el, "r8").innerHTML = Ms.map((m, i) => `M = ${m}: <b>${pct(acc[i])}</b>`).join("<br>");
      });
    }
  });

  /* ---------- 9. Pool vs network ---------- */
  pages.push({
    id: "pool", part: "Part 4 · Your experiment", title: "Two ways to get a number",
    html: () => `
      <h1>Two ways to get a number</h1>
      <p><b>Walsh's ATOM</b> (A Theory Of Magnitude) proposes that time, space and quantity share common metrics in the brain.
      The simplest version of “one magnitude” for your task is a <b>pool</b>: add up all the input, like pouring every dot's
      contrast into one jug, then read the level.</p>
      <div class="eq">pool estimate = round( total input over the 5 pulse steps, plus noise ÷ (5 × 0.33) )
        <small>A linear sum does not care how the total is split between dots.</small></div>
      <p>The OCOS network is different: it keeps <b>items</b> apart, and they compete. So the two make different predictions
      for your mixtures.</p>
      <div class="panel">
        <div class="controls">${slider("n9", "number of dots N", 2, 6, 1, 4)}</div>
        <div class="row"><button class="small-btn" id="go9">Compare at s = 0, 0.3, 0.6 (1,000 trials each)</button></div>
        <canvas id="p9" class="plot"></canvas><div id="r9" class="readout"></div>
      </div>
      ${RULE(`The pool's accuracy is <b>the same for every spread</b> (with the same noise, its sum is identical).
        The network's accuracy <b>falls</b> with spread. A drop in people's accuracy with spread would therefore count against a
        <i>simple linear</i> pool.`)}
      ${box("rule", "CAREFUL", `It would not rule out every pooling idea. The paper notes that a pool that compresses each dot's
        contrast (for example, sums √contrast) would also lose a bit with spread. So a cost in your data is evidence <i>against
        linear pooling</i>, not proof of OCOS.`)}
      ${quiz("q_pool", "Your participants are less accurate for large-spread displays than for uniform ones (same N). Which model does that fit better?", [
        ["The linear pool", false, "The linear pool predicts no change with spread."],
        ["The item-based network (or a non-linear pool)", true, "Yes — and keep both options open in your Discussion."],
        ["Neither — spread should never matter", false, "The network predicts that it matters, especially at 4–5 dots."]])}`,
    setup: el => {
      bindSliders(el, ["n9"], {}, () => {});
      $(el, "go9").addEventListener("click", () => {
        const n = val(el, "n9"), ss = [0, 0.3, 0.6];
        const net = ss.map(s => O.runMany({ n, s, sigma: 0.03 }, 1000, 31).accuracy);
        const pool = ss.map(s => O.poolMany({ n, s, sigma: 0.03 }, 1000, 32).accuracy);
        P.linePlot($(el, "p9"), { series: [
          { x: ss, y: net, color: C.blue, width: 2.5, markers: true, label: "OCOS network" },
          { x: ss, y: pool, color: C.orange, width: 2.5, markers: true, dash: [6, 4], label: "linear pool" }],
          xticks: ss, xlim: [-0.05, 0.65], ylim: [0, 1.02], xlab: "spread s (0 = uniform, 0.3 = small, 0.6 = large)", ylab: "proportion correct" });
        $(el, "r9").innerHTML = `<table class="t"><thead><tr><th>N = ${n}</th><th>uniform</th><th>small</th><th>large</th></tr></thead><tbody>
          <tr><td>network</td>${net.map(v => `<td>${f3(v)}</td>`).join("")}</tr>
          <tr><td>pool</td>${pool.map(v => `<td>${f3(v)}</td>`).join("")}</tr></tbody></table>`;
      });
    }
  });

  /* ---------- 10. Her experiment ---------- */
  pages.push({
    id: "experiment", part: "Part 4 · Your experiment", title: "From the model to your displays",
    html: () => `
      <h1>From the model to your displays</h1>
      <p>Your task shows N = 3, 4 or 5 dots in three conditions with the same <b>mean Weber contrast 0.5</b>.
      The model turns contrast into input by <b>input = 0.33 × contrast / 0.5</b>.</p>
      <div class="panel">
        <div class="controls">${slider("n10", "number of dots N", 3, 5, 1, 4)}</div>
        <div class="two" style="grid-template-columns:1fr 1fr 1fr">
          <div><b>uniform</b><canvas id="d_u" class="dots"></canvas><div id="t_u" style="font-size:15px"></div></div>
          <div><b>small spread</b><canvas id="d_s" class="dots"></canvas><div id="t_s" style="font-size:15px"></div></div>
          <div><b>large spread</b><canvas id="d_l" class="dots"></canvas><div id="t_l" style="font-size:15px"></div></div>
        </div>
        ${NOTE(`Your screen is not calibrated, so these are only illustrations. The grey levels (0–255) are the ones the task uses
          on its background of 128.`)}
      </div>
      <h2>The model's predictions</h2>
      <div class="panel">
        <div class="row">${select("k10", "trials per cell", [[1000, "1,000"], [5000, "5,000 (as paper; slower)"]], 1000)}
          <button class="small-btn" id="go10">Compute the 3 × 3 table</button></div>
        <div id="r10"></div>
      </div>
      ${box("rule", "HOW TO READ THIS", `<ul>
        <li>The model has no guessing, no lapses and no milliseconds. Real people will be far less extreme.</li>
        <li>Compare the <b>pattern</b>: (1) large spread costs more than small spread; (2) the cost grows from 3 to 4–5 dots;
          (3) errors should be <b>undercounts</b> (paper: mean signed error −0.515 at 4 dots, large spread).</li>
        <li>If people instead <i>overcount</i> heterogeneous displays, that would go against this mechanism at these settings.</li></ul>`)}
      ${quiz("q_exp", "Which result in your data would most clearly go AGAINST the model's mechanism?", [
        ["Accuracy falls with spread at 4–5 dots", false, "That is what the model predicts."],
        ["Errors on large-spread displays are mostly overcounts", true, "Yes: the model loses the weakest dot, so it predicts undercounts."],
        ["3 dots are counted well in every condition", false, "The model predicts that too (about 98–100%)."]])}`,
    setup: el => {
      const show = () => {
        const n = val(el, "n10");
        [["u", "uniform"], ["s", "small"], ["l", "large"]].forEach(([k, cond], j) => {
          const cs = O.conditionContrasts(n, cond), gs = cs.map(c => O.weberToGrey(c));
          P.dotDisplay($(el, "d_" + k), gs, 10 + n + j);
          $(el, "t_" + k).innerHTML = `contrast: ${cs.map(f2).join(", ")}<br>grey: ${gs.join(", ")}<br>input: ${cs.map(c => f3(0.33 * c / 0.5)).join(", ")}`;
        });
      };
      bindSliders(el, ["n10"], {}, show); show();
      $(el, "go10").addEventListener("click", () => {
        const k = val(el, "k10"), conds = [["uniform", 0], ["small", 0.3], ["large", 0.6]];
        const rows = conds.map(([nm, s]) => `<tr><td>${nm}</td>${[3, 4, 5].map(n => `<td>${f3(O.runMany({ n, s, sigma: 0.03 }, k, 500 + n).accuracy)}</td>`).join("")}</tr>`).join("");
        $(el, "r10").innerHTML = `<table class="t"><thead><tr><th>proportion correct</th><th>N = 3</th><th>N = 4</th><th>N = 5</th></tr></thead><tbody>${rows}</tbody></table>
          <p style="font-size:15px;color:#5d5d5d">Paper (5,000 trials): uniform 1, 1, .661; small 1, 1, .579; large .981, .485, .0002.</p>`;
      });
    }
  });

  /* ---------- 11. Wrap-up ---------- */
  pages.push({
    id: "wrapup", part: "Finish", title: "Summary, glossary and your answers",
    html: () => {
      const ids = Object.keys(QUIZ_DEFS), done = ids.filter(i => QUIZ[i]);
      const revisit = done.filter(i => !QUIZ[i].right_first_time);
      return `
      <h1>Summary</h1>
      ${SHORT(`<ol>
        <li>Each dot drives one node. Nodes excite themselves (α) and inhibit each other (β). The count = nodes above θ after the display.</li>
        <li>Alone, a node settles at α − 1: a small memory.</li>
        <li>With competition, the weakest dot can be pushed out <i>after</i> the display ends.</li>
        <li>The <b>edge</b> (first-loss spread) shrinks as N grows: 0.888, 0.791, 0.672, 0.447, 0.006 for N = 2–6 at β = 0.15.</li>
        <li><b>Stable ≠ safe</b>: 5 equal nodes are stable, but a big early spread still knocks one out.</li>
        <li>With noise, 4 dots at large spread are right only about half the time, mostly because of noisy background nodes during the display. That number depends on how many background nodes there are.</li>
        <li>A linear pool ignores spread; the network does not. A cost of spread in people argues against linear pooling.</li></ol>`)}
      <h2>Your check questions</h2>
      <p>You answered <b>${done.length}</b> of ${ids.length}. Trying again is part of learning; nothing is graded.</p>
      ${revisit.length ? `<p>You might like to look again at: ${revisit.map(i => `<a style="cursor:pointer;color:#0072B2;text-decoration:underline" data-go="${QUIZ[i].page}" tabindex="0">${pages[QUIZ[i].page].title}</a>`).join(", ")}.</p>` : ""}
      <div class="row"><button class="small-btn" id="dl">Download my answers (JSON file)</button></div>
      ${NOTE(`The file stays on your computer. Send it to your supervisor only if you want to.`)}
      <h2>Glossary</h2>
      <table class="t"><tbody>
        <tr><td><b>node</b></td><td style="text-align:left">one model unit; one per possible item</td></tr>
        <tr><td><b>background node</b></td><td style="text-align:left">a node that gets no dot (66 of the 70 when N = 4)</td></tr>
        <tr><td><b>self-excitation α</b></td><td style="text-align:left">how strongly a node keeps itself on (2.2)</td></tr>
        <tr><td><b>inhibition β</b></td><td style="text-align:left">how strongly total activity pushes every node down (0.13, 0.15, 0.17)</td></tr>
        <tr><td><b>threshold θ</b></td><td style="text-align:left">a node above 0.1 at step 50 is counted</td></tr>
        <tr><td><b>spread s</b></td><td style="text-align:left">how uneven the inputs are; mean stays 0.33. Small = 0.3, large = 0.6</td></tr>
        <tr><td><b>edge / first-loss spread</b></td><td style="text-align:left">smallest spread at which the noise-free model loses a dot</td></tr>
        <tr><td><b>shrink factor C/A²</b></td><td style="text-align:left">how much a tiny difference between equal nodes is multiplied each step</td></tr>
        <tr><td><b>capacity K</b></td><td style="text-align:left">largest number of equal nodes that is stable</td></tr>
        <tr><td><b>noise σ</b></td><td style="text-align:left">size of the random wobble added each step (0.03)</td></tr>
        <tr><td><b>linear pool</b></td><td style="text-align:left">adds all input into one number; ignores how it is split</td></tr>
        <tr><td><b>subscript</b></td><td style="text-align:left">the small label that says which one: x<sub>3</sub> = activity of node 3</td></tr>
        <tr><td><b>Σ (sum sign)</b></td><td style="text-align:left">add up a list</td></tr>
        <tr><td><b>fixed point</b></td><td style="text-align:left">a value a repeated rule gives back unchanged</td></tr>
        <tr><td><b>slope</b></td><td style="text-align:left">how much the output changes per small change of input</td></tr>
        <tr><td><b>multiplier / gain</b></td><td style="text-align:left">the number a gap is multiplied by at each step; below 1 shrinks, above 1 grows</td></tr>
        <tr><td><b>standard deviation</b></td><td style="text-align:left">typical size of random scatter (σ for the noise)</td></tr>
        <tr><td><b>standard error</b></td><td style="text-align:left">typical scatter of an estimate, √(p(1 − p)/n) for a proportion</td></tr>
        <tr><td><b>log scale</b></td><td style="text-align:left">an axis where each doubling takes the same space</td></tr>
        <tr><td><b>Weber contrast</b></td><td style="text-align:left">(dot luminance − background) / background</td></tr>
      </tbody></table>
      <h2>Where this is in the paper</h2>
      <table class="t"><tbody>
        <tr><td>The idea; the counting network</td><td style="text-align:left">Section 1, and the update rule (Eq. 2) in Section 2</td></tr>
        <tr><td>How much unevenness can it take?</td><td style="text-align:left">Computational tests: spreads at first loss (Table 1)</td></tr>
        <tr><td>Stable is not the same as safe</td><td style="text-align:left">Section 2: the capacity calculation; why a stable state can lose an item</td></tr>
        <tr><td>Maths 3 and 4</td><td style="text-align:left">Section 2: fixed point x* = A − 1, the multipliers, and the gap equation</td></tr>
        <tr><td>Noise pages</td><td style="text-align:left">Noise during encoding and maintenance (Table 2)</td></tr>
        <tr><td>Two ways to get a number; your displays</td><td style="text-align:left">A pooled comparator and prospective predictions</td></tr>
      </tbody></table>
      ${STUCK(`Write down the page title and what you expected versus what you saw, and bring it to your next meeting.
        “I expected X but saw Y” is the most useful sentence in science.`)}`;
    },
    setup: el => {
      el.querySelectorAll("[data-go]").forEach(a => a.addEventListener("click", () => root.OCOSNAV.go(+a.dataset.go)));
      $(el, "dl").addEventListener("click", () => {
        const visits = root.OCOSNAV.jsPsych.data.get().values().map(d => ({ page: d.page, seconds: Math.round((d.rt || 0) / 1000) }));
        const blob = new Blob([JSON.stringify({ saved: new Date().toISOString(), answers: QUIZ, page_visits: visits }, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "ocos_explorer_answers.json";
        document.body.appendChild(a); a.click(); a.remove();
      });
    }
  });

  root.OCOSPAGES = { pages, wireQuizzes };
})(window);
