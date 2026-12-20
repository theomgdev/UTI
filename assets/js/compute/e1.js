// E1. The 2025 rule is centred Hebb plus a constant drift. Port of experiments/e1_kernel_drift.py.
import { makeRng, patterns, row, corrupt, overlap, mean, std, LoopNet, driftOfKernel, geomGrid } from '../lib/uti.js';

export function makeNet(seq, p, n, rule, eps) {
  if (rule === 'hebb') return new LoopNet(seq, p, n, { A: 1, drift: 0 });
  const { A, D } = driftOfKernel(1, eps);
  return new LoopNet(seq, p, n, { A, drift: D * p });
}

// One trial: corrupt seq[0] by 10%, free-run 2P+5 steps.
// Returns recall (mean overlap over the last P steps), consensus |<x>| and the trajectory.
export function trial({ n, p, rule, eps = 0.01, seed = 1, noise = 0.1, keepTraj = false }) {
  const rng = makeRng(seed);
  const seq = patterns(p, n, rng);
  const net = makeNet(seq, p, n, rule, eps);
  const steps = 2 * p + 5;
  let x = corrupt(row(seq, 0, n), noise, rng);
  const traj = keepTraj ? [Float64Array.from(x)] : null;
  const ms = [], overl = [overlap(x, row(seq, 0, n))], cons = [Math.abs(mean(x))];
  for (let t = 1; t <= steps; t++) {
    x = net.step(x);
    const m = overlap(x, row(seq, t % p, n));
    overl.push(m); cons.push(Math.abs(mean(x)));
    if (t >= steps - p + 1) ms.push(m);
    if (keepTraj) traj.push(Float64Array.from(x));
  }
  return { recall: mean(ms), consensus: Math.abs(mean(x)), overlaps: overl, cons, traj, seq };
}

export function pGrid(n) { return geomGrid(2, 0.45 * n, 18); }

// Capacity sweep: for each N and rule, the largest P whose mean recall >= 0.9
// (all smaller P also pass). Stops a curve as soon as it fails, like the paper.
export function sweep({ ns = [100, 200, 400], rules = [['hebb', null], ['kernel', 0.01], ['kernel', 2]], seeds = 3, thresh = 0.9 }, progress = () => {}) {
  const total = ns.length * rules.length; let done = 0;
  const capacity = {}, curves = [];
  for (const n of ns) {
    for (const [rule, eps] of rules) {
      const key = rule === 'hebb' ? 'hebb' : `kernel_eps=${eps}`;
      let cap = 0;
      const curve = [];
      for (const p of pGrid(n)) {
        const rs = [], cs = [];
        for (let s = 0; s < seeds; s++) {
          const r = trial({ n, p, rule, eps, seed: 1000 * n + 17 * p + s });
          rs.push(r.recall); cs.push(r.consensus);
        }
        const rec = mean(rs);
        curve.push({ p, recall: rec, recall_sd: std(rs), consensus: mean(cs) });
        if (rec >= thresh) cap = p; else break;
      }
      (capacity[key] ||= {})[n] = cap;
      curves.push({ n, key, curve });
      progress(++done / total);
    }
  }
  const fits = {};
  for (const [key, d] of Object.entries(capacity)) {
    const xs = Object.keys(d).map(Number), ys = xs.map((k) => d[k]);
    if (ys.every((v) => v > 0) && xs.length > 1) fits[key] = fitPower(xs, ys);
  }
  return { capacity, fits, curves };
}

export function fitPower(xs, ys) {
  const lx = xs.map(Math.log), ly = ys.map(Math.log);
  const mx = lx.reduce((a, b) => a + b) / lx.length, my = ly.reduce((a, b) => a + b) / ly.length;
  let sxy = 0, sxx = 0;
  for (let i = 0; i < lx.length; i++) { sxy += (lx[i] - mx) * (ly[i] - my); sxx += (lx[i] - mx) ** 2; }
  const b = sxy / sxx;
  return { exponent: b, prefactor: Math.exp(my - b * mx) };
}
