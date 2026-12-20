// E3. The 7-70 rule: when does early experience dominate? Port of experiments/e3_primacy.py.
// const / decay / 1/t only ever store the 8 input patterns, so W is kept exactly as
// sum_k c_k p_k p_k^T (diagonal removed). The self-taught regime learns its own
// states, so it uses a dense matrix.
import { makeRng, patterns, row, mean, std, signInto, harmonic } from '../lib/uti.js';

export const N = 300, T = 1000, F_EARLY = 0.07, K = 4;

class LowRank {
  constructor(pats, n) { this.pats = pats; this.n = n; this.m = pats.length / n; this.c = new Float64Array(this.m); this.proj = new Float64Array(this.m); }
  field(x, h) {
    const { pats, n, m, c, proj } = this; let csum = 0;
    for (let k = 0; k < m; k++) { let s = 0; const o = k * n; for (let i = 0; i < n; i++) s += pats[o + i] * x[i]; proj[k] = s * c[k]; csum += c[k]; }
    for (let j = 0; j < n; j++) { let s = 0; for (let k = 0; k < m; k++) s += pats[k * n + j] * proj[k]; h[j] = s - csum * x[j]; }
    return h;
  }
}
class Dense {
  constructor(n) { this.n = n; this.W = new Float64Array(n * n); }
  field(x, h) { const { W, n } = this; for (let j = 0; j < n; j++) { let s = 0; const o = j * n; for (let i = 0; i < n; i++) s += W[o + i] * x[i]; h[j] = s; } return h; }
  addOuter(v, eta) { const { W, n } = this; for (let j = 0; j < n; j++) { const a = eta * v[j], o = j * n; for (let i = 0; i < n; i++) if (i !== j) W[o + i] += a * v[i]; } }
}

function quad(net, x, h) { net.field(x, h); let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * h[i]; return s; }

export function weightFraction(net, early, late, n) {
  const h = new Float64Array(n);
  let se = 0, sl = 0;
  for (let k = 0; k < K; k++) { se += quad(net, row(early, k, n), h); sl += quad(net, row(late, k, n), h); }
  return se / (se + sl);
}

export function basinShare(net, early, late, n, rng, probes = 400, iters = 40) {
  const h = new Float64Array(n); let e = 0, l = 0, okc = 0;
  for (let q = 0; q < probes; q++) {
    let x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = rng.pm();
    for (let t = 0; t < iters; t++) { net.field(x, h); signInto(h, x); }
    let best = -1, bm = -1;
    for (let k = 0; k < 2 * K; k++) {
      const p = k < K ? row(early, k, n) : row(late, k - K, n);
      let d = 0; for (let i = 0; i < n; i++) d += x[i] * p[i];
      d = Math.abs(d) / n; if (d > bm) { bm = d; best = k; }
    }
    if (bm > 0.8) { okc++; if (best < K) e++; else l++; }
  }
  return { share: e / Math.max(e + l, 1), converged: okc / probes };
}

export function recall(net, pats, n, rng, noise = 0.1) {
  const h = new Float64Array(n); let ok = 0; const m = pats.length / n;
  for (let k = 0; k < m; k++) {
    const p = row(pats, k, n); const y = Float64Array.from(p);
    for (let i = 0; i < n; i++) if (rng.random() < noise) y[i] = -y[i];
    for (let t = 0; t < 30; t++) { net.field(y, h); signInto(h, y); }
    let d = 0; for (let i = 0; i < n; i++) d += y[i] * p[i];
    if (Math.abs(d) / n > 0.95) ok++;
  }
  return ok / m;
}

export function run({ regime = 'const', seed = 0, beta = 0.5, probes = 400, n = N }, progress = () => {}) {
  const rng = makeRng(seed);
  const early = patterns(K, n, rng), late = patterns(K, n, rng);
  const both = new Float64Array(2 * K * n); both.set(early); both.set(late, K * n);
  const tEarly = Math.floor(F_EARLY * T);
  let net;
  if (regime === 'self') net = new Dense(n); else net = new LowRank(both, n);
  const h = new Float64Array(n);
  for (let t = 1; t <= T; t++) {
    const isEarly = t <= tEarly; const k = rng.int(K);
    const u = isEarly ? row(early, k, n) : row(late, k, n);
    let eta = 1 / n;
    if (regime === 'inv_t') eta = 1 / (t * n);
    if (regime === 'decay') for (let q = 0; q < net.c.length; q++) net.c[q] *= 1 - 0.004;
    if (regime === 'self') {
      let v = u;
      if (!isEarly) {
        const x = Float64Array.from(u);
        for (let i = 0; i < n; i++) if (rng.random() < 0.3) x[i] = -x[i];
        for (let it = 0; it < 6; it++) {
          net.field(x, h);
          let m = 0; for (let i = 0; i < n; i++) m += h[i]; m /= n;
          let s = 0; for (let i = 0; i < n; i++) s += (h[i] - m) ** 2; s = Math.sqrt(s / n) + 1e-12;
          for (let i = 0; i < n; i++) x[i] = h[i] / s + beta * u[i] >= 0 ? 1 : -1;
        }
        v = x;
      }
      net.addOuter(v, eta);
      if (t % 100 === 0) progress((t / T) * 0.6);
    } else {
      net.c[isEarly ? k : K + k] += eta;
    }
  }
  const prng = makeRng(seed + 999);
  const bs = basinShare(net, early, late, n, prng, probes);
  progress(0.9);
  return { regime, beta, share: bs.share, converged: bs.converged, weight_fraction: weightFraction(net, early, late, n), early_recall: recall(net, early, n, rng), late_recall: recall(net, late, n, rng) };
}

export function summarise(rs) {
  const keys = ['share', 'converged', 'weight_fraction', 'early_recall', 'late_recall'];
  const d = {}; for (const k of keys) d[k] = mean(rs.map((r) => r[k]));
  d.share_sd = std(rs.map((r) => r.share)); return d;
}

// Left panel of Figure 4, built directly: basin share as a function of the
// early share of strength fe, W = fe * C_early + (1 - fe) * C_late.
export function strengthSweep({ seeds = 3, probes = 300, n = N, steps = 19 } = {}, progress = () => {}) {
  const fes = []; for (let i = 0; i < steps; i++) fes.push(0.05 + (0.9 * i) / (steps - 1));
  const acc = fes.map(() => ({ share: [], early: [], late: [] }));
  for (let s = 0; s < seeds; s++) {
    const rng = makeRng(100 + s);
    const early = patterns(K, n, rng), late = patterns(K, n, rng);
    const both = new Float64Array(2 * K * n); both.set(early); both.set(late, K * n);
    fes.forEach((fe, i) => {
      const net = new LowRank(both, n);
      for (let k = 0; k < K; k++) { net.c[k] = fe; net.c[K + k] = 1 - fe; }
      acc[i].share.push(basinShare(net, early, late, n, makeRng(100 + s + 5), probes).share);
      acc[i].early.push(recall(net, early, n, rng)); acc[i].late.push(recall(net, late, n, rng));
    });
    progress((s + 1) / seeds);
  }
  return fes.map((fe, i) => ({ early_weight_fraction: fe, share: mean(acc[i].share), share_sd: std(acc[i].share), early_recall: mean(acc[i].early), late_recall: mean(acc[i].late) }));
}

// Exact share of strength held by the first fraction f of T updates under eta = 1/t
export function invTShare(f, t) { return harmonic(Math.floor(f * t)) / harmonic(t); }
export function tFor(f, target) {
  let lo = 2, hi = 1e12;
  if (invTShare(f, hi) < target) return Infinity;
  for (let i = 0; i < 200; i++) { const mid = Math.sqrt(lo * hi); if (invTShare(f, mid) < target) lo = mid; else hi = mid; }
  return hi;
}
