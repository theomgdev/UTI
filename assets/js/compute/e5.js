// E5. Binary units, graded units, and a weight budget. Port of experiments/e5_binary_stability.py.
import { makeRng, patterns, row, mean, std, matvec } from '../lib/uti.js';

export const DEFAULTS = { N: 200, T: 4000, ETA: 0.001, EPS: 0.01, ROW_NORM: 1.0 };

function act(h, unit) {
  if (unit === 'binary') return h >= 0 ? 1 : -1;
  if (unit === 'graded_steep') return Math.tanh(4 * h);
  return Math.tanh(h);
}

// One run of the stream: 10 inputs, each held for 5 steps, learning at every step.
export function run({ unit = 'binary', rule = 'hebb', scaling = true, seed = 300, T = DEFAULTS.T, logEvery = 50 }, progress = () => {}) {
  const { N, ETA, EPS, ROW_NORM } = DEFAULTS;
  const rng = makeRng(seed);
  const pats = patterns(10, N, rng);
  const W = new Float64Array(N * N);
  const sd = 1 / Math.sqrt(N);
  for (let i = 0; i < W.length; i++) W[i] = rng.normal() * sd;
  for (let j = 0; j < N; j++) W[j * N + j] = 0;
  let x = new Float64Array(N); for (let i = 0; i < N; i++) x[i] = act(rng.normal(), unit);
  const h = new Float64Array(N); let xn = new Float64Array(N);
  const sq = Math.sqrt(N);
  const log = []; const states = []; const labels = [];
  let finite = true;
  for (let t = 0; t < T; t++) {
    const k = Math.floor(t / 5) % 10; const u = row(pats, k, N);
    matvec(W, x, N, h);
    for (let j = 0; j < N; j++) xn[j] = act(h[j] / sq + u[j], unit);
    // learn: dW[j,i] = eta * xn_j * x_i (/ max(|xn_j - x_i|, eps) for the kernel)
    for (let j = 0; j < N; j++) {
      const o = j * N, a = ETA * xn[j];
      if (rule === 'hebb') { for (let i = 0; i < N; i++) if (i !== j) W[o + i] += a * x[i]; }
      else for (let i = 0; i < N; i++) if (i !== j) W[o + i] += (a * x[i]) / Math.max(Math.abs(xn[j] - x[i]), EPS);
    }
    if (scaling) {
      for (let j = 0; j < N; j++) {
        let s = 0; const o = j * N;
        for (let i = 0; i < N; i++) s += W[o + i] * W[o + i];
        const f = ROW_NORM / (Math.sqrt(s) + 1e-12);
        for (let i = 0; i < N; i++) W[o + i] *= f;
      }
    }
    const tmp = x; x = xn; xn = tmp;
    if (t % logEvery === 0 || t === T - 1) {
      let s = 0; for (let i = 0; i < W.length; i++) s += W[i] * W[i];
      const wn = Math.sqrt(s);
      if (!Number.isFinite(wn)) { finite = false; log.push({ t, w_norm: Infinity, consensus: NaN }); break; }
      log.push({ t, w_norm: wn, consensus: Math.abs(mean(x)) });
      if (t % 500 === 0) progress(t / T);
    }
    if (t >= T - 500) { states.push(Float64Array.from(x)); labels.push(k); }
  }
  // selectivity: overlap with own input minus mean overlap with the others
  let sel = NaN;
  if (states.length) {
    let own = 0, other = 0;
    states.forEach((s, idx) => {
      const lab = labels[idx]; let tot = 0, mine = 0;
      for (let k = 0; k < 10; k++) {
        const p = row(pats, k, N); let d = 0;
        for (let i = 0; i < N; i++) d += Math.sign(s[i]) * p[i];
        d /= N; tot += d; if (k === lab) mine = d;
      }
      own += mine; other += (tot - mine) / 9;
    });
    sel = (own - other) / states.length;
  }
  // memory: input switched off, 20% corrupted cue, 10 free steps
  let memory = NaN; const mem = [];
  if (finite) {
    for (let k = 0; k < 10; k++) {
      const p = row(pats, k, N);
      let y = Float64Array.from(p);
      for (let i = 0; i < N; i++) if (rng.random() < 0.2) y[i] = -y[i];
      for (let s = 0; s < 10; s++) { matvec(W, y, N, h); for (let j = 0; j < N; j++) y[j] = act(h[j] / sq, unit); }
      let d = 0; for (let i = 0; i < N; i++) d += Math.sign(y[i]) * p[i];
      mem.push(d / N);
    }
    memory = mean(mem);
  }
  return { log, selectivity: sel, memory, final_w_norm: log[log.length - 1].w_norm, final_consensus: mean(log.slice(-5).map((r) => r.consensus)) };
}

export const CONFIGS = (() => {
  const c = [];
  for (const unit of ['binary', 'graded', 'graded_steep'])
    for (const rule of ['kernel', 'hebb'])
      for (const scaling of [false, true]) c.push({ unit, rule, scaling });
  return c;
})();

export function runAll({ seeds = 1, T = DEFAULTS.T } = {}, progress = () => {}) {
  const out = []; let done = 0; const total = CONFIGS.length * seeds;
  for (const cfg of CONFIGS) {
    const sels = [], mems = [];
    let log = null;
    for (let s = 0; s < seeds; s++) {
      const r = run({ ...cfg, seed: 300 + s, T }, (f) => progress((done + f) / total));
      sels.push(r.selectivity); mems.push(r.memory); if (!log) log = r.log;
      done++; progress(done / total);
    }
    const fin = (a) => a.filter(Number.isFinite);
    out.push({ ...cfg, selectivity: mean(fin(sels)), selectivity_sd: std(fin(sels)), memory: mean(fin(mems)), memory_sd: std(fin(mems)), log });
  }
  return out;
}
