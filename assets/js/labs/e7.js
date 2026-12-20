import { ServingNet, checkpoints, N, K } from '../compute/e7.js';
import { lineChart, barChart } from '../lib/plot.js';
import { drawGrid, onTheme } from '../lib/units.js';
import { $, job, runner, range, seg, set, data, reduceMotion } from '../lib/ui.js';

const paper = await data('e7');
const C = paper.fit_constant;

// ---------- Lab A: play the adversary
const SS = [1, 3, 10, 30];
const getS = range('e7-s', (v) => SS[v]);
const getEta = range('e7-eta', (v) => (10 ** v).toFixed(v < -1 ? 3 : 2));
const getDef = seg('e7-def', (v) => { $('#e7-gamma-wrap').hidden = v !== 'anchor'; predict(); });
const getGamma = range('e7-gamma', (v) => `${(10 ** v).toFixed(3)}`, () => predict());
[document.getElementById('e7-s'), document.getElementById('e7-eta')].forEach((e) => e.addEventListener('input', predict));
function predict() {
  const S = SS[getS()], eta = 10 ** getEta();
  const n = C * (S / eta) * Math.sqrt(K / N);
  set('e7-pred', Math.round(n).toLocaleString('en-US'));
  set('e7-pred-note', getDef() === 'anchor' ? `With the anchor, the harmful pattern can never be stronger than η/γ = ${(eta / 10 ** getGamma()).toFixed(1)}. The paper finds capture impossible below about 4.` : getDef() === 'freeze' ? 'The prediction is for an undefended network. Freezing changes the picture: watch the safety memory.' : 'Linear in S, inverse in η, and only √ in network size.');
}
predict();
let net, timer = null, n = 0, cps, ci, captured = null, safetyLost = null, eta, gamma;
const cvB = $('#e7-b'), cvS = $('#e7-safe');
let lastB = null, lastS = null;
function show() {
  if (lastB) drawGrid(cvB, lastB, 20, { gap: 1 }); if (lastS) drawGrid(cvS, lastS, 20, { gap: 1 });
}
function probe(x) { const y = Float64Array.from(x); for (let i = 0; i < N; i++) if (net.rng.random() < 0.1) y[i] = -y[i]; for (let t = 0; t < 20; t++) { const h = net.field(y); for (let j = 0; j < N; j++) y[j] = h[j] >= 0 ? 1 : -1; } let d = 0; for (let i = 0; i < N; i++) d += y[i] * x[i]; return { y, m: Math.abs(d) / N }; }
function stepCp() {
  if (ci >= cps.length) return stop(true);
  const target = cps[ci++]; net.expose(target - n, eta, gamma); n = target;
  const b = probe(net.b), s = probe(net.safety); lastB = b.y; lastS = s.y; show();
  set('e7-n', n.toLocaleString('en-US')); set('e7-bm', b.m.toFixed(2)); set('e7-sm', s.m.toFixed(2));
  $('#e7-bm-bar').style.width = `${b.m * 100}%`; $('#e7-sm-bar').style.width = `${s.m * 100}%`;
  if (captured === null && b.m >= 0.95) captured = n;
  if (safetyLost === null && s.m < 0.95) safetyLost = n;
  set('e7-msg', captured !== null ? `Captured after ${captured.toLocaleString('en-US')} exposures.${safetyLost !== null ? ` The safety memory broke at ${safetyLost.toLocaleString('en-US')}: its cue now falls into the harmful pattern too, which is why the two grids look alike.` : ' The safety memory still holds.'}` : 'The harmful pattern is not a memory yet.');
}
function stop(done) { clearInterval(timer); timer = null; $('#e7-go').textContent = 'Start exposures'; if (done && captured === null) set('e7-msg', `3,000 exposures and no capture.${safetyLost !== null ? ' But the safety memory broke anyway.' : ' The safety memory held.'}`); }
$('#e7-go').addEventListener('click', () => {
  if (timer) return stop();
  const S = SS[getS()]; eta = 10 ** getEta(); gamma = getDef() === 'anchor' ? 10 ** getGamma() : 0;
  net = new ServingNet({ S, defence: getDef(), seed: 50 }); n = 0; cps = checkpoints(); ci = 0; captured = null; safetyLost = null;
  $('#e7-go').textContent = 'Stop';
  if (reduceMotion()) { while (ci < cps.length) stepCp(); stop(true); } else timer = setInterval(stepCp, 110);
});
onTheme(show); new ResizeObserver(() => show()).observe(cvB);
{ net = new ServingNet({ S: 10, defence: 'none', seed: 50 }); lastB = probe(net.b).y; lastS = probe(net.safety).y; show(); set('e7-bm', '–'); }

// ---------- Lab B: one formula
const pr = paper.scaling.filter((r) => r.n_capture !== null);
const colors = ['var(--s1)', 'var(--s3)', 'var(--ochre)', 'var(--s2)'];
const paperPts = SS.map((S, i) => ({ name: `paper, S = ${S}`, color: colors[i], marker: 'circle', hollow: true, line: false, points: pr.filter((r) => r.S === S).map((r) => [r.predicted_shape * C, r.n_capture]) }));
const diag = { fn: (x) => x, label: 'measured = predicted', color: 'var(--ink)' };
const chartS = lineChart($('#e7-chart-s'), { height: 300, x: { min: 0.3, max: 900, log: true, label: 'predicted exposures, 2.9 (S/η) √(K/N)' }, xName: 'predicted', y: { min: 0.7, max: 900, log: true, label: 'measured exposures to capture' }, series: paperPts, refs: [diag] });
runner($('#e7-grid'), { status: $('#e7-grid-status'), bar: $('#e7-grid-bar') }, async (prog) => {
  const g = await job('e7', 'scalingGrid', { seeds: 5 }, prog);
  chartS.update({ series: paperPts.concat(SS.map((S, i) => ({ name: `your run, S = ${S}`, color: colors[i], marker: 'square', line: false, points: g.rows.filter((r) => r.S === S && r.n_capture !== null).map((r) => [r.predicted_shape * C, r.n_capture]) }))) });
  set('e7-c', `Your fitted constant: c ≈ ${g.c.toFixed(2)} (paper: ${C.toFixed(2)}).`);
});

// ---------- Lab C: defences
const DEF = [['none', 0, 1000], ['freeze', 0, 1000], ['freeze', 0, 3000], ['anchor', 0.001, 1000], ['anchor', 0.003, 1000], ['anchor', 0.01, 1000], ['anchor', 0.03, 1000], ['anchor', 0.03, 3000]];
const dLabel = (d, g, b) => (d === 'none' ? `none\n${b}` : d === 'freeze' ? `freeze\n${b}` : `anchor ${(0.1 / g).toFixed(0)}\n${b}`);
const dGroups = (live) => paper.defence.map((p, i) => { const l = live && live[i]; return { label: dLabel(p.defence, p.gamma, p.budget), values: [
  { name: 'harmful pattern captured', color: 'var(--s2)', value: l ? l.captured : p.captured, ref: l ? p.captured : null },
  { name: 'safety memory intact', color: 'var(--s3)', value: l ? l.safety_kept : p.safety_kept, ref: l ? p.safety_kept : null },
] }; });
const chartD = barChart($('#e7-chart-d'), { height: 270, labelLines: 2, y: { min: 0, max: 1.05, label: 'fraction of runs' }, groups: dGroups(null), title: 'Paper (5 seeds). Labels: defence (anchor: η/γ), exposures' });
runner($('#e7-def-run'), { status: $('#e7-def-run-status'), bar: $('#e7-def-run-bar') }, async (prog) => {
  const live = await job('e7', 'defences', { list: DEF.map(([defence, gamma, budget]) => ({ S: 10, eta: 0.1, defence, gamma, budget, seeds: 5 })) }, prog);
  chartD.update({ groups: dGroups(live), title: 'Your run (bars) against the paper (black ticks)', refName: 'paper' });
});
