// E6. Growing the network: zero loss or not? Port of experiments/e6_growth.py.
import { makeRng, patterns, row, mean, std, matvec, addOuter, zeroDiag } from '../lib/uti.js';

export const N0 = 200, N1 = 200, P0 = 20, P1 = 20;

function hebb(pats, p, n, scale) { const W = new Float64Array(n * n); for (let k = 0; k < p; k++) addOuter(W, row(pats, k, n), row(pats, k, n), n, scale); zeroDiag(W, n); return W; }

export function recall(W, n, pats, nKnown, p, rng, noise = 0.1, steps = 30) {
  const ok = []; const h = new Float64Array(n); const stride = pats.length / p;
  for (let k = 0; k < p; k++) {
    const x = pats.subarray(k * stride, (k + 1) * stride);
    const y = new Float64Array(n); for (let i = 0; i < n; i++) y[i] = rng.pm();
    for (let i = 0; i < nKnown; i++) y[i] = rng.random() < noise ? -x[i] : x[i];
    for (let s = 0; s < steps; s++) { matvec(W, y, n, h); for (let j = 0; j < n; j++) y[j] = h[j] >= 0 ? 1 : -1; }
    let d = 0; for (let i = 0; i < nKnown; i++) d += y[i] * x[i];
    ok.push(Math.abs(d) / nKnown);
  }
  return mean(ok);
}

export function run({ mode = 'grow', sigma = 0, seed = 0, rehearse = false }) {
  const rng = makeRng(seed);
  const old = patterns(P0, N0, rng);
  const w = hebb(old, P0, N0, 1 / N0);
  let s1 = 0, s2 = 0, cnt = 0;
  for (let j = 0; j < N0; j++) for (let i = 0; i < N0; i++) if (i !== j) { const v = w[j * N0 + i]; s1 += v; s2 += v * v; cnt++; }
  const typical = Math.sqrt(s2 / cnt - (s1 / cnt) ** 2);
  if (mode === 'before') return { old: recall(w, N0, old, N0, P0, rng), new: null };
  if (mode === 'no_growth') {
    const nw = patterns(P1, N0, rng);
    for (let k = 0; k < P1; k++) addOuter(w, row(nw, k, N0), row(nw, k, N0), N0, 1 / N0);
    zeroDiag(w, N0);
    return { old: recall(w, N0, old, N0, P0, rng), new: recall(w, N0, nw, N0, P1, rng) };
  }
  const n = N0 + N1; const big = new Float64Array(n * n);
  for (let j = 0; j < N0; j++) big.set(w.subarray(j * N0, (j + 1) * N0), j * n);
  if (sigma > 0) {
    const s = sigma * typical;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = rng.normal() * s; if (!(j < N0 && i < N0)) big[j * n + i] += r; }
  }
  if (rehearse) {
    for (let j = 0; j < N0; j++) for (let i = 0; i < N0; i++) big[j * n + i] = 0;
    const ext = new Float64Array(n);
    for (let k = 0; k < P0; k++) {
      ext.set(row(old, k, N0)); for (let i = N0; i < n; i++) ext[i] = rng.pm();
      addOuter(big, ext, ext, n, 1 / n);
    }
  }
  const nw = patterns(P1, n, rng);
  for (let k = 0; k < P1; k++) addOuter(big, row(nw, k, n), row(nw, k, n), n, 1 / n);
  zeroDiag(big, n);
  return { old: recall(big, n, old, N0, P0, rng), new: recall(big, n, nw, n, P1, rng) };
}

export function summary(cfg, seeds = 4, progress = () => {}) {
  const o = [], nw = [];
  for (let s = 0; s < seeds; s++) { const r = run({ ...cfg, seed: s }); o.push(r.old); if (r.new !== null) nw.push(r.new); progress((s + 1) / seeds); }
  return { ...cfg, old: mean(o), old_sd: std(o), new: nw.length ? mean(nw) : null, new_sd: nw.length ? std(nw) : null };
}
