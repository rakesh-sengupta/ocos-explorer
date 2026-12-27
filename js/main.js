/* =====================================================================
   main.js -- runs the pages as a looping jsPsych trial with Back / Next.
   Open a page directly with ?page=5 (pages are numbered from 0).
   ===================================================================== */
(function () {
  "use strict";
  const { pages, wireQuizzes } = window.OCOSPAGES;
  const jsPsych = initJsPsych({});
  const state = { idx: 0, jump: null, choices: [] };

  const start = parseInt(jsPsych.data.getURLVariable("page"), 10);
  if (!isNaN(start) && start >= 0 && start < pages.length) state.idx = start;

  function choicesFor(i) {
    if (i === 0) return ["Start →"];
    if (i === pages.length - 1) return ["← Back"];
    return ["← Back", "Next →"];
  }

  window.OCOSNAV = {
    jsPsych,
    go(k) { state.jump = k; jsPsych.finishTrial({ nav: "jump", page: pages[state.idx].id }); },
    goId(id) { const k = pages.findIndex(p => p.id === id); if (k >= 0) this.go(k); }
  };

  const pageTrial = {
    type: jsPsychHtmlButtonResponse,
    stimulus: () => {
      const p = pages[state.idx];
      const frac = state.idx / (pages.length - 1);
      return `<div class="topbar"><span>${p.part} &nbsp;·&nbsp; page ${state.idx} of ${pages.length - 1}</span>
        <span style="display:flex;gap:14px;align-items:center">
          <a class="contents" style="cursor:pointer;color:#0072B2;text-decoration:underline" id="toc" tabindex="0">Contents</a>
          <span class="progress" aria-hidden="true"><div style="width:${(100 * frac).toFixed(0)}%"></div></span></span></div>
        <div id="page-${p.id}">${p.html()}</div>`;
    },
    choices: () => (state.choices = choicesFor(state.idx)),
    button_layout: "flex",
    data: () => ({ page: pages[state.idx].id }),
    on_load: () => {
      window.scrollTo(0, 0);
      const el = document.getElementById("page-" + pages[state.idx].id);
      const toc = document.getElementById("toc");
      const goToc = () => window.OCOSNAV.go(0);
      toc.addEventListener("click", goToc);
      toc.addEventListener("keydown", e => { if (e.key === "Enter") goToc(); });
      el.querySelectorAll("[data-goid]").forEach(a => {
        const go = () => window.OCOSNAV.goId(a.dataset.goid);
        a.addEventListener("click", go);
        a.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
      });
      try { pages[state.idx].setup(el); }
      catch (err) { console.error(err); el.insertAdjacentHTML("beforeend", `<p class="bad">Something went wrong on this page: ${err.message}</p>`); }
      wireQuizzes(el, state.idx);
    },
    on_finish: data => {
      if (data.nav === "jump") { state.idx = state.jump; state.jump = null; return; }
      const label = state.choices[data.response] || "";
      if (label.startsWith("←")) state.idx = Math.max(0, state.idx - 1);
      else state.idx = Math.min(pages.length - 1, state.idx + 1);
    }
  };

  jsPsych.run([{ timeline: [pageTrial], loop_function: () => true }]);
})();
