import { trial } from '../compute/e1.js';
import { driftOfKernel } from '../lib/uti.js';
import { lineChart, fmt } from '../lib/plot.js';
import { drawRaster, onTheme } from '../lib/units.js';
import { $, job, runner, range, set, data } from '../lib/ui.js';

// ---------- Lab A: one loop, two rules
const nSel = $('#e1-n'), epsSel = $('#e1-eps');
const getP = range('e1-p', (v) => v, () => runA());
let seed = 1;
let last = null;
function runA() {
  const n = +nSel.value, p = getP(), eps = +epsSel.value;
  document.getElementById('e1-p').max = Math.round(0.45 * n);
  const h = trial({ n, p, rule: 'hebb', seed, keepTraj: true });
  const k = trial({ n, p, rule: 'kernel', eps, seed, keepTraj: true });
  last = { h, k, p, eps };
  drawA();
  set('e1-hebb-r', h.recall.toFixed(2)); set('e1-kern-r', k.recall.toFixed(2));
  set('e1-hebb-c', h.consensus.toFixed(2)); set('e1-kern-c', k.consensus.toFixed(2));
  set('e1-kern-label', `2025 rule, ε = ${eps}`);
  const { A, D } = driftOfKernel(1, eps);
  set('e1-A', fmt(A, 2)); set('e1-D', fmt(D, 2)); set('e1-DP', fmt(D * p, 1));
  set('e1-ratio', eps >= 2 ? 'At ε = 2 the drift is exactly zero and the two rules are the same rule.' : k.recall < 0.5 && k.consensus > 0.9 ? 'Here the drift has won: the 2025 network fell into consensus.' : k.recall > 0.9 ? 'This loop still fits under the drift. Push P up and watch the right-hand picture turn into stripes.' : 'The loop is breaking up.');
  chartA.update({ series: [
    { name: 'centred Hebb: overlap', color: 'var(--s1)', points: h.overlaps.map((v, i) => [i, v]) },
    { name: `2025 rule: overlap`, color: 'var(--s2)', points: k.overlaps.map((v, i) => [i, v]) },
    { name: `2025 rule: consensus |⟨x⟩|`, color: 'var(--s2)', dash: 'dot', points: k.cons.map((v, i) => [i, v]) },
  ] });
}
function drawA() {
  if (!last) return;
  const rows = Math.min(last.h.traj.length, 90);
  const cellH = Math.max(2, Math.min(5, Math.floor(270 / rows)));
  drawRaster($('#e1-raster-h'), last.h.traj.slice(0, rows), { units: 80, cellH });
  drawRaster($('#e1-raster-k'), last.k.traj.slice(0, rows), { units: 80, cellH });
}
const chartA = lineChart($('#e1-chart-a'), { height: 230, x: { min: 0, label: 'time step', tipFmt: (v) => v }, xName: 'step', y: { min: -1, max: 1, label: 'overlap with the loop' }, series: [] });
[nSel, epsSel].forEach((s) => s.addEventListener('change', runA));
$('#e1-new').addEventListener('click', () => { seed++; runA(); });
onTheme(drawA); new ResizeObserver(() => drawA()).observe($('#e1-raster-h'));
runA();

// ---------- Lab B: capacity sweep
const paper = await data('e1');
const NS = [100, 200, 400, 800];
const paperSeries = [
  { name: 'paper: centred Hebb', color: 'var(--s1)', marker: 'circle', hollow: true, line: false, points: NS.map((n) => [n, paper.capacity.hebb[n]]) },
  { name: 'paper: 2025 rule, ε = 0.01', color: 'var(--s2)', marker: 'square', hollow: true, line: false, points: NS.map((n) => [n, paper.capacity['kernel_eps=0.01'][n]]) },
];
const sqrtRef = { fn: (n) => Math.sqrt(n), label: '√N', color: 'var(--muted)' };
const linRef = { fn: (n) => 0.24 * n, label: '0.24 N', color: 'var(--muted)' };
const chartB = lineChart($('#e1-chart-b'), { height: 300, x: { min: 80, max: 1000, log: true, label: 'network size N', ticks: [100, 200, 400, 800] }, xName: 'N', y: { min: 2, max: 300, log: true, label: 'loop capacity P' }, series: paperSeries, refs: [sqrtRef, linRef] });
set('e1-fit-paper', `paper: centred Hebb ∝ N^${paper.fits.hebb.exponent.toFixed(2)}, 2025 rule ∝ N^${paper.fits['kernel_eps=0.01'].exponent.toFixed(2)}`);
runner($('#e1-sweep'), { status: $('#e1-sweep-status'), bar: $('#e1-sweep-bar') }, async (prog) => {
  const ns = $('#e1-800').checked ? NS : NS.slice(0, 3);
  const r = await job('e1', 'sweep', { ns, seeds: 3 }, prog);
  const live = [
    { name: 'your run: centred Hebb', color: 'var(--s1)', marker: 'circle', points: ns.map((n) => [n, r.capacity.hebb[n]]) },
    { name: 'your run: 2025 rule, ε = 0.01', color: 'var(--s2)', marker: 'square', points: ns.map((n) => [n, r.capacity['kernel_eps=0.01'][n]]) },
    { name: 'your run: 2025 rule, ε = 2 (no drift)', color: 'var(--s3)', dash: true, marker: 'diamond', points: ns.map((n) => [n, r.capacity['kernel_eps=2'][n]]) },
  ];
  chartB.update({ series: paperSeries.concat(live) });
  set('e1-fit-live', `your run: centred Hebb ∝ N^${r.fits.hebb.exponent.toFixed(2)}, 2025 rule ∝ N^${r.fits['kernel_eps=0.01'].exponent.toFixed(2)}, ε = 2 ∝ N^${r.fits['kernel_eps=2'].exponent.toFixed(2)}`);
});
