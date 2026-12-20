// E2. Loops as working memory, and "thinking time". Port of experiments/e2_loops.py.
import { makeRng, patterns, row, overlap, mean, std, LoopNet, signInto } from '../lib/uti.js';

// Part A: a loop of P = alpha*N patterns, temporal Hebb (scaled 1/N), replayed
// from a perfect start for 60 steps. Returns the overlap trace and the final overlap.
export function loopTrial({ n, alpha, seed = 1, steps = 60 }) {
  const p = Math.max(1, Math.round(alpha * n));
  const rng = makeRng(seed);
  const seq = patterns(p, n, rng);
  const net = new LoopNet(seq, p, n, { A: 1 / n });
  let x = Float64Array.from(row(seq, 0, n));
  const trace = [1];
  for (let t = 1; t <= steps; t++) {
    x = net.step(x);
    trace.push(overlap(x, row(seq, t % p, n)));
  }
  return { p, trace, final: trace[steps] };
}

export function loopSweep({ ns = [500], alphas = range(0.10, 0.42, 0.02), seeds = 3 }, progress = () => {}) {
  const rows = []; const total = ns.length * alphas.length; let done = 0;
  for (const n of ns) for (const a of alphas) {
    const f = [];
    for (let s = 0; s < seeds; s++) f.push(loopTrial({ n, alpha: a, seed: 10000 + n + 37 * Math.round(a * n) + s }).final);
    rows.push({ n, alpha: a, m_final: mean(f), m_sd: std(f) });
    progress(++done / total);
  }
  return rows;
}

export function range(a, b, d) { const o = []; for (let v = a; v < b - 1e-9; v += d) o.push(Math.round(v * 1000) / 1000); return o; }

// Part B: fixed-point memories (symmetric Hebb), N units. Settling = steps until
// the state stops changing. A memory set is built once and reused across cues.
export class FixedPointNet {
  constructor({ n = 1024, p = 51, seed = 1 }) {
    this.n = n; this.p = p; this.rng = makeRng(seed);
    this.pats = patterns(p, n, this.rng);
    // symmetric: next == seq. LoopNet with next = seq gives sum_mu xi xi^T x, diag removed.
    this.net = new LoopNet(this.pats, p, n, { A: 1 / n, next: this.pats });
  }
  pattern(k) { return row(this.pats, k, this.n); }
  step(x) { return this.net.step(x); }
  // run until fixed; returns { steps, x, path(overlaps with target) }
  settle(x0, target, maxSteps = 60) {
    let x = Float64Array.from(x0);
    const path = [overlap(x, target)];
    for (let t = 1; t < maxSteps; t++) {
      const y = this.net.step(x);
      let same = true;
      for (let i = 0; i < y.length; i++) if (y[i] !== x[i]) { same = false; break; }
      if (same) return { steps: t - 1, x, path };
      x = y; path.push(overlap(x, target));
    }
    return { steps: maxSteps, x, path };
  }
}

export function settleSweep({ n = 1000, alphas = [0.02, 0.05, 0.08, 0.11], noises = [0.05, 0.15, 0.25, 0.35, 0.42], seeds = 3, trials = 10 }, progress = () => {}) {
  const rows = []; const total = alphas.length * noises.length; let done = 0;
  for (const alpha of alphas) {
    const p = Math.floor(alpha * n);
    for (const noise of noises) {
      const times = [], ok = [];
      for (let s = 0; s < seeds; s++) {
        const fp = new FixedPointNet({ n, p, seed: 77 + s + Math.floor(1000 * alpha) });
        for (let tr = 0; tr < trials; tr++) {
          const k = fp.rng.int(p);
          const target = fp.pattern(k);
          const x0 = Float64Array.from(target);
          for (let i = 0; i < n; i++) if (fp.rng.random() < noise) x0[i] = -x0[i];
          const r = fp.settle(x0, target);
          times.push(r.steps); ok.push(overlap(r.x, target) > 0.95 ? 1 : 0);
        }
      }
      rows.push({ alpha, noise, t_mean: mean(times), t_sd: std(times), success: mean(ok) });
      progress(++done / total);
    }
  }
  return rows;
}

export { signInto };
