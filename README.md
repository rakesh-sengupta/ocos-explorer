# OCOS explorer

An interactive, self-paced tutorial on the computational side of the contrast-heterogeneity
subitizing project. It runs in the browser as a jsPsych page and needs no installation.
Every number on the site is computed live by `js/model.js`, which implements the same update
rule as the FACEIT paper's `run.py`.

**For My Students:** open the GitHub Pages link your supervisor sends you. That is all. Nothing is
recorded or sent anywhere. On the last page you can download your answers if you want to.

## What is inside (17 pages, about an hour; two sittings is fine)

| Page | Topic | Paper |
|---|---|---|
| 0 | Welcome and contents | |
| 1 | Maths 1: symbols, subscripts, Σ, and why evenly spaced inputs keep the mean (and total) fixed | Section 2 notation |
| 2 | Maths 2: functions and slope; F(x) and its slope 1/(1 + x)², tangent-line widget | |
| 3 | Maths 3: iterated rules and fixed points; cobweb plots for a·x + b and for α·F(x) (x* = α − 1) | Capacity calculation |
| 4 | Maths 4: multipliers (shrink vs grow, halving time) and the exact gap equation C/[(1 + x_i)(1 + x_j)] | "Why a stable state can lose an item" |
| 5 | Maths 5: normal noise (68/95 rule), probability as long-run proportion, standard error √(p(1 − p)/n), log scales | Noise section |
| 6–8 | One dot, one node; a single self-exciting node (x* = α − 1); two nodes competing | Section 1; Eq. 2 |
| 9 | The full 70-node counting network (N, spread s, β) | Eq. 2 |
| 10 | First-loss spread ("edge") for N = 2–6 by scan + bisection | Table 1 |
| 11 | Capacity K and the shrink factor C/A²: stable is not safe | Section 2 |
| 12 | Noise: many trials, accuracy and signed-error histogram | Noise section |
| 13 | Background-node noise, pulse vs delay noise, sweep over M | Table 2 |
| 14 | Linear pool (ATOM-style common magnitude) vs the network | Pooled comparator |
| 15 | Her three display conditions, grey levels, and the 3 × 3 prediction table | Prospective predictions |
| 16 | Summary, glossary, quiz review, download answers | |

Part 0 (pages 1–5) can be skipped by anyone comfortable with the maths; later pages carry
"Maths reminder" links back to the page they rely on. Each content page has a short "check yourself" question with immediate feedback. Nothing is
timed or graded. A page can be opened directly with `?page=9` (pages are numbered from 0).

## Files

```
index.html              entry page
css/style.css           readable layout: large type, cream background, Okabe-Ito colours
js/model.js             the OCOS model (browser and Node)
js/plots.js             small canvas plotting helpers (no external libraries)
js/pages.js             the text, widgets and quizzes of every page
js/main.js              jsPsych loop with Back / Next / Contents navigation
lib/jspsych/            jsPsych 8.2.3 + html-button-response 2.1.0 (MIT, see THIRD_PARTY.md)
tests/check_model.js    checks model.js against the paper's numbers
```

The only external request is the Atkinson Hyperlegible font from Google Fonts; if it is blocked,
the page falls back to Arial.

## Put it on GitHub Pages

1. Create a public repository, e.g. `rakesh-sengupta/ocos-explorer`, and push these files to `main`
   (with `index.html` at the top level).
2. Repository **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   branch `main`, folder `/ (root)`, **Save**.
3. After a minute the site is at `https://rakesh-sengupta.github.io/ocos-explorer/`.

To try it locally first: `python3 -m http.server` in this folder, then open
`http://localhost:8000`.

## Check the model against the paper

```
node tests/check_model.js
```

This checks the deterministic first-loss spreads at β = .13, .15, .17 (all within ±.0005 of the
paper), K and C/A², the noisy accuracies (N = 4 large spread with all, target-only, pulse-only and
delay-only noise; N = 5 uniform; N = 3 large spread), the linear pool, and the task's grey levels.
Noisy values use JavaScript's own random numbers, so they agree with the paper within Monte Carlo
error (tolerance ±.03), not digit for digit.

## Model parameters (as in the paper)

M = 70 nodes, α = 2.2, β ∈ {.13, .15, .17}, I0 = .33, input for the first L = 5 updates, T = 50
updates, threshold θ = .1, noise σ = .03. Target inputs are I0(1 + s·q_i) with q evenly spaced from
−1 to +1. Contrast c maps to input .33·c/.5, so the small (.35–.65) and large (.2–.8) mixtures are
s = .3 and s = .6.
