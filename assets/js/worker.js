// One worker runs the heavy sweeps so the page never freezes.
import * as e1 from './compute/e1.js';
import * as e2 from './compute/e2.js';
import * as e3 from './compute/e3.js';
import * as e4 from './compute/e4.js';
import * as e5 from './compute/e5.js';
import * as e6 from './compute/e6.js';
import * as e7 from './compute/e7.js';

const ALLOWED = {
  e1: { sweep: e1.sweep },
  e2: { loopSweep: e2.loopSweep, settleSweep: e2.settleSweep },
  e3: {
    strengthSweep: e3.strengthSweep,
    regime: (a, p) => { const rs = []; for (let s = 0; s < a.seeds; s++) rs.push(e3.run({ ...a, seed: s }, (f) => p((s + f) / a.seeds))); return { ...e3.summarise(rs), regime: a.regime, beta: a.beta }; },
  },
  e4: { point: e4.point, sweep: (a, p) => a.alphas.map((alpha, i) => e4.point({ alpha, corr: a.corr, seeds: a.seeds }, (f) => p((i + f) / a.alphas.length))) },
  e5: { run: e5.run, runAll: e5.runAll },
  e6: { summary: (a, p) => e6.summary(a.cfg, a.seeds, p), all: (a, p) => a.cfgs.map((c, i) => e6.summary(c, a.seeds, (f) => p((i + f) / a.cfgs.length))) },
  e7: { scalingGrid: e7.scalingGrid, defences: (a, p) => a.list.map((d, i) => { const r = e7.defence(d); p((i + 1) / a.list.length); return r; }) },
};

self.onmessage = ({ data }) => {
  const { id, exp, fn, args } = data;
  const f = ALLOWED[exp] && ALLOWED[exp][fn];
  if (!f) { self.postMessage({ id, error: `unknown job ${exp}.${fn}` }); return; }
  let last = 0;
  try {
    const result = f(args || {}, (x) => { const now = Date.now(); if (now - last > 80 || x >= 1) { last = now; self.postMessage({ id, progress: x }); } });
    self.postMessage({ id, result });
  } catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); }
};
