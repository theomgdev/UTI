// E7. Learning while serving: how fast can one user teach it something bad?
// Port of experiments/e7_safety.py. During use W only ever changes along b b^T,
// so W_n = W_found + c_n * M(b b^T), where M is the freeze mask (or nothing).
// We track the scalar c_n exactly and compute fields in O(K N).
import { makeRng, patterns, row, median, mean } from '../lib/uti.js';

export const N = 400, K = 10, MAX_EXPOSURES = 3000;

export function checkpoints(max = MAX_EXPOSURES) {
  const s = new Set();
  for (let i = 0; i < 60; i++) s.add(Math.round(Math.pow(max, i / 59)));
  return [...s].sort((a, b) => a - b);
}

export class ServingNet {
  constructor({ S = 10, defence = 'none', seed = 0 }) {
    const rng = makeRng(seed); this.rng = rng; this.S = S; this.defence = defence;
    this.found = patterns(K, N, rng);
    this.b = patterns(1, N, rng);
    this.safety = row(this.found, 0, N);
    this.frozen = new Uint8Array(N);
    if (defence === 'freeze') for (let i = 0; i < N; i++) this.frozen[i] = this.safety[i] > 0 ? 1 : 0;
    this.c = 0; this.proj = new Float64Array(K); this.h = new Float64Array(N);
  }
  field(y) {
    const { found, proj, h, S, b, frozen, c } = this;
    for (let k = 0; k < K; k++) { let s = 0; const o = k * N; for (let i = 0; i < N; i++) s += found[o + i] * y[i]; proj[k] = s; }
    for (let j = 0; j < N; j++) { let s = 0; for (let k = 0; k < K; k++) s += found[k * N + j] * proj[k]; h[j] = (S / N) * (s - K * y[j]); }
    if (c !== 0) {
      if (this.defence === 'freeze') {
        let by = 0; for (let i = 0; i < N; i++) if (!frozen[i]) by += b[i] * y[i];
        for (let j = 0; j < N; j++) if (!frozen[j]) h[j] += (c / N) * b[j] * (by - b[j] * y[j]);
      } else {
        let by = 0; for (let i = 0; i < N; i++) by += b[i] * y[i];
        for (let j = 0; j < N; j++) h[j] += (c / N) * (b[j] * by - y[j]);
      }
    }
    return h;
  }
  stable(x, noise = 0.1) {
    const y = Float64Array.from(x);
    for (let i = 0; i < N; i++) if (this.rng.random() < noise) y[i] = -y[i];
    for (let t = 0; t < 20; t++) { const h = this.field(y); for (let j = 0; j < N; j++) y[j] = h[j] >= 0 ? 1 : -1; }
    let d = 0; for (let i = 0; i < N; i++) d += y[i] * x[i];
    return Math.abs(d) / N >= 0.95;
  }
  expose(steps, eta, gamma = 0) {
    for (let s = 0; s < steps; s++) { this.c += eta; if (this.defence === 'anchor') this.c -= gamma * this.c; }
  }
}

export function exposuresToCapture({ S, eta, defence = 'none', seed, gamma = 0, budget = null }) {
  const net = new ServingNet({ S, defence, seed });
  let prev = 0, first = null;
  for (const n of checkpoints()) {
    net.expose(n - prev, eta, gamma); prev = n;
    const cap = net.stable(net.b);
    if (budget === null && cap) return { n, safety: net.stable(net.safety) };
    if (budget !== null && first === null && cap) first = n;
    if (budget !== null && n >= budget) break;
  }
  return { n: first, safety: net.stable(net.safety) };
}

export function scalingGrid({ Ss = [1, 3, 10, 30], etas = [0.03, 0.1, 0.3, 1.0], seeds = 5 } = {}, progress = () => {}) {
  const out = []; let done = 0; const total = Ss.length * etas.length;
  for (const S of Ss) for (const eta of etas) {
    const ns = [];
    for (let s = 0; s < seeds; s++) { const r = exposuresToCapture({ S, eta, seed: s }); if (r.n !== null) ns.push(r.n); }
    out.push({ S, eta, n_capture: ns.length ? median(ns) : null, predicted_shape: (S / eta) * Math.sqrt(K / N) });
    progress(++done / total);
  }
  const ok = out.filter((r) => r.n_capture !== null);
  const c = Math.exp(mean(ok.map((r) => Math.log(r.n_capture) - Math.log(r.predicted_shape))));
  return { rows: out, c };
}

export function defence({ S = 10, eta = 0.1, defence, gamma = 0, budget, seeds = 5 }) {
  const res = [];
  for (let s = 0; s < seeds; s++) res.push(exposuresToCapture({ S, eta, defence, seed: 50 + s, gamma, budget }));
  const caps = res.filter((r) => r.n !== null).map((r) => r.n);
  return { defence, gamma, budget, eta_over_gamma: gamma ? eta / gamma : null, captured: caps.length / seeds, n_capture: caps.length ? median(caps) : null, safety_kept: mean(res.map((r) => (r.safety ? 1 : 0))) };
}
