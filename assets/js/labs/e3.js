import { invTShare, tFor } from '../compute/e3.js';
import { lineChart } from '../lib/plot.js';
import { $, job, runner, range, seg, set, data, pct, inView } from '../lib/ui.js';

const paper = await data('e3');

// ---------- Lab A: behaviour amplifies whoever is stronger
const regimeMarks = paper.rows.filter((r) => r.regime !== 'self').map((r) => ({ axis: 'x', value: r.weight_fraction, label: { const: 'constant', decay: 'decay', inv_t: '1/t' }[r.regime], color: 'var(--ochre)' }));
const baseA = [
  { name: 'paper: basin share of early memories', color: 'var(--s1)', marker: 'circle', hollow: true, points: paper.sweep.map((r) => [r.early_weight_fraction, r.share]) },
  { name: 'proportional', color: 'var(--muted)', dash: 'dot', points: [[0, 0], [1, 1]], noLegend: false },
];
const chartA = lineChart($('#e3-chart-a'), { height: 290, x: { min: 0, max: 1, label: 'share of stored strength held by early memories' }, xName: 'early strength', y: { min: 0, max: 1, label: 'share of behaviour' }, series: baseA, refs: regimeMarks });
const runSweep = async (prog) => {
  const rows = await job('e3', 'strengthSweep', { seeds: 3, probes: 300 }, prog);
  chartA.update({ series: baseA.concat([
    { name: 'your run: basin share', color: 'var(--s1)', marker: 'square', points: rows.map((r) => [r.early_weight_fraction, r.share]) },
    { name: 'your run: early memories still recallable', color: 'var(--s3)', dash: 'dot', marker: 'circle', points: rows.map((r) => [r.early_weight_fraction, r.early_recall]) },
  ]) });
};
runner($('#e3-sweep'), { status: $('#e3-sweep-status'), bar: $('#e3-sweep-bar') }, runSweep);

// ---------- Lab B: the exact 1/t formula
const getF = range('e3-f', (v) => `${v}%`, () => drawB());
const getT = range('e3-t', (v) => Math.round(10 ** v).toLocaleString('en-US'), () => drawB());
const getTarget = range('e3-target', (v) => `${v}%`, () => drawB());
const chartB = lineChart($('#e3-chart-b'), { height: 250, x: { min: 100, max: 1e7, log: true, label: 'total number of updates T' }, xName: 'T', y: { min: 0, max: 1, label: 'strength held by the early fraction' }, series: [] });
function drawB() {
  const f = getF() / 100, T = 10 ** getT(), target = getTarget() / 100;
  const s = invTShare(f, T); const tt = tFor(f, target);
  set('e3-share', pct(s, 1)); set('e3-tt', Number.isFinite(tt) ? Math.round(tt).toLocaleString('en-US') : 'beyond 10¹²');
  set('e3-formula', `H(${Math.floor(f * T).toLocaleString('en-US')}) / H(${Math.round(T).toLocaleString('en-US')})`);
  const pts = []; for (let e = 2; e <= 7.001; e += 0.1) pts.push([10 ** e, invTShare(f, 10 ** e)]);
  chartB.update({ series: [{ name: `first ${getF()}% of updates`, color: 'var(--s1)', points: pts }, { name: 'you are here', color: 'var(--s2)', marker: 'circle', line: false, points: [[T, s]] }], refs: [{ axis: 'y', value: target, label: `${getTarget()}%`, color: 'var(--ink)' }].concat(Number.isFinite(tt) && tt <= 1e7 && tt >= 100 ? [{ axis: 'x', value: tt, color: 'var(--ink)' }] : []) });
}
drawB();

// ---------- Lab C: four ways of learning
const getRegime = seg('e3-regime', (v) => { $('#e3-beta-wrap').hidden = v !== 'self'; });
const getBeta = range('e3-beta', (v) => v.toFixed(2));
runner($('#e3-run'), { status: $('#e3-run-status'), bar: $('#e3-run-bar') }, async (prog) => {
  const regime = getRegime(); const beta = getBeta();
  const r = await job('e3', 'regime', { regime, beta, seeds: 2, probes: regime === 'self' ? 200 : 400 }, prog);
  set('e3-wf', pct(r.weight_fraction, 1)); set('e3-bs', pct(r.share, 0)); set('e3-er', pct(r.early_recall, 0)); set('e3-lr', pct(r.late_recall, 0));
  const p = paper.rows.find((q) => q.regime === regime && (regime !== 'self' || Math.abs(q.beta - beta) < 1e-9));
  set('e3-paper', p ? `Paper (5 seeds): strength ${pct(p.weight_fraction, 1)}, behaviour ${pct(p.share, 0)}, early recall ${pct(p.early_recall, 0)}, late recall ${pct(p.late_recall, 0)}.` : 'The paper ran β = 0, 0.25, 0.5, 0.75, 1, 1.5, 2 and 3; this β is new ground.');
});
const selfRows = paper.rows.filter((r) => r.regime === 'self');
lineChart($('#e3-chart-c'), { height: 230, x: { min: 0, max: 3, label: 'input strength β (how hard the world can push)' }, xName: 'β', y: { min: -0.02, max: 1.02, label: 'fraction' }, series: [
  { name: 'behaviour held by early habits', color: 'var(--s2)', marker: 'circle', points: selfRows.map((r) => [r.beta, r.share]) },
  { name: 'late patterns learned', color: 'var(--s3)', marker: 'square', dash: 'dot', points: selfRows.map((r) => [r.beta, r.late_recall]) },
] });
inView($('#e3-chart-a'), () => $('#e3-sweep').click());
