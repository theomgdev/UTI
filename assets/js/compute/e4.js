// E4. Dream-only training versus dream minus wake. Port of experiments/e4_dream.py.
import { makeRng, mean, std } from '../lib/uti.js';

export const N_IN = 200, N_OUT = 100;

function correlated(p, n, rng, c) {
  const proto = new Float64Array(n); for (let i = 0; i < n; i++) proto[i] = rng.pm();
  const a = new Float64Array(p * n);
  for (let k = 0; k < p; k++) for (let i = 0; i < n; i++) a[k * n + i] = rng.random() < (1 + c) / 2 ? proto[i] : rng.pm();
  return a;
}
function random(p, n, rng) { const a = new Float64Array(p * n); for (let i = 0; i < a.length; i++) a[i] = rng.pm(); return a; }

export function make(p, rng, c) {
  if (c === 0) return { u: random(p, N_IN, rng), y: random(p, N_OUT, rng) };
  return { u: correlated(p, N_IN, rng, c), y: correlated(p, N_OUT, rng, c) };
}

export function trainDream(u, y, p) {
  const W = new Float64Array(N_OUT * N_IN);
  for (let k = 0; k < p; k++) for (let o = 0; o < N_OUT; o++) { const a = y[k * N_OUT + o]; for (let i = 0; i < N_IN; i++) W[o * N_IN + i] += a * u[k * N_IN + i]; }
  return W;
}

export function trainContrastive(u, y, p, rng, kappa = 0, epochs = 100) {
  const W = new Float64Array(N_OUT * N_IN); const h = new Float64Array(N_OUT); const norm = new Float64Array(N_OUT);
  const idx = Array.from({ length: p }, (_, i) => i);
  for (let e = 0; e < epochs; e++) {
    for (let i = p - 1; i > 0; i--) { const j = rng.int(i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    let changed = 0;
    for (const k of idx) {
      const uk = k * N_IN, yk = k * N_OUT; let any = false;
      for (let o = 0; o < N_OUT; o++) {
        let s = 0, nn = 0; const ro = o * N_IN;
        for (let i = 0; i < N_IN; i++) { s += W[ro + i] * u[uk + i]; if (kappa) nn += W[ro + i] * W[ro + i]; }
        h[o] = s; norm[o] = Math.sqrt(nn) + 1e-12;
      }
      for (let o = 0; o < N_OUT; o++) {
        const target = y[yk + o];
        const bad = kappa === 0 ? (h[o] >= 0 ? 1 : -1) !== target : target * h[o] < kappa * norm[o];
        if (bad) { any = true; const ro = o * N_IN; for (let i = 0; i < N_IN; i++) W[ro + i] += target * u[uk + i]; }
      }
      if (any) changed++;
    }
    if (!changed) break;
  }
  return W;
}

export function predict(W, x) {
  const out = new Float64Array(N_OUT);
  for (let o = 0; o < N_OUT; o++) { let s = 0; const ro = o * N_IN; for (let i = 0; i < N_IN; i++) s += W[ro + i] * x[i]; out[o] = s >= 0 ? 1 : -1; }
  return out;
}

export function score(W, u, y, p, rng, noise = 0.1) {
  let ok = 0; const x = new Float64Array(N_IN);
  for (let k = 0; k < p; k++) {
    for (let i = 0; i < N_IN; i++) { const v = u[k * N_IN + i]; x[i] = rng.random() < noise ? -v : v; }
    const out = predict(W, x);
    for (let o = 0; o < N_OUT; o++) if (out[o] === y[k * N_OUT + o]) ok++;
  }
  return ok / (p * N_OUT);
}

export function point({ alpha, corr, seeds = 3 }, progress = () => {}) {
  const p = Math.max(1, Math.floor(alpha * N_IN));
  const keys = ['dream', 'contrastive', 'contrastive_margin'];
  const res = Object.fromEntries(keys.map((k) => [k, []])), clean = Object.fromEntries(keys.map((k) => [k, []]));
  let example = null;
  for (let s = 0; s < seeds; s++) {
    const rng = makeRng(5000 + s + Math.floor(100 * alpha) + Math.floor(1000 * corr));
    const { u, y } = make(p, rng, corr);
    const ws = { dream: trainDream(u, y, p), contrastive: trainContrastive(u, y, p, rng), contrastive_margin: trainContrastive(u, y, p, rng, 2.0) };
    for (const k of keys) { res[k].push(score(ws[k], u, y, p, rng)); clean[k].push(score(ws[k], u, y, p, rng, 0)); }
    if (s === 0) {
      const x = u.slice(0, N_IN);
      example = { target: Array.from(y.slice(0, N_OUT)), dream: Array.from(predict(ws.dream, x)), contrastive: Array.from(predict(ws.contrastive, x)) };
    }
    progress((s + 1) / seeds);
  }
  const row = { alpha, corr, p, example };
  for (const k of keys) { row[k] = mean(res[k]); row[k + '_sd'] = std(res[k]); row[k + '_clean'] = mean(clean[k]); }
  return row;
}
