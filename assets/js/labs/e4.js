import { lineChart } from '../lib/plot.js';
import { drawGrid, onTheme } from '../lib/units.js';
import { $, job, runner, range, seg, set, data, pct } from '../lib/ui.js';

const paper = await data('e4');
const getAlpha = range('e4-alpha', (v) => `${v.toFixed(2)} (P = ${Math.max(1, Math.floor(v * 200))} pairs)`);
const getCorr = seg('e4-corr', () => drawPaper());
let example = null;
function drawExample() {
  if (!example) return;
  drawGrid($('#e4-target'), example.target, 50, { gap: 1 });
  const miss = (out) => Uint8Array.from(out.map((v, i) => (v !== example.target[i] ? 1 : 0)));
  drawGrid($('#e4-dream'), example.dream, 50, { gap: 1, tint: miss(example.dream) });
  drawGrid($('#e4-contr'), example.contrastive, 50, { gap: 1, tint: miss(example.contrastive) });
  const wrong = (o) => o.reduce((s, v, i) => s + (v !== example.target[i]), 0);
  set('e4-dream-miss', `${wrong(example.dream)} of 100 bits wrong`); set('e4-contr-miss', `${wrong(example.contrastive)} of 100 bits wrong`);
}
runner($('#e4-run'), { status: $('#e4-run-status'), bar: $('#e4-run-bar') }, async (prog) => {
  const r = await job('e4', 'point', { alpha: getAlpha(), corr: +getCorr(), seeds: 2 }, prog);
  set('e4-d', pct(r.dream, 1)); set('e4-dc', pct(r.dream_clean, 1));
  set('e4-c', pct(r.contrastive, 1)); set('e4-cc', pct(r.contrastive_clean, 1));
  set('e4-m', pct(r.contrastive_margin, 1)); set('e4-mc', pct(r.contrastive_margin_clean, 1));
  example = r.example; drawExample();
});
onTheme(drawExample); new ResizeObserver(() => drawExample()).observe($('#e4-target'));

const chart = lineChart($('#e4-chart'), { height: 270, x: { min: 0, max: 1.55, label: 'pairs stored per input unit, P / N_in' }, xName: 'P/N_in', y: { min: 0.45, max: 1.01, label: 'output bits correct, 10% noisy cue' }, series: [], refs: [{ axis: 'y', value: 0.5, label: 'chance', color: 'var(--muted)' }] });
let live = null;
function drawPaper() {
  const c = +getCorr(); const rows = paper.rows.filter((r) => Math.abs(r.corr - c) < 1e-9);
  const s = rows.length ? [
    { name: 'paper: dream only', color: 'var(--s2)', marker: 'circle', hollow: true, points: rows.map((r) => [r.alpha, r.dream]) },
    { name: 'paper: dream minus wake', color: 'var(--s1)', marker: 'square', hollow: true, points: rows.map((r) => [r.alpha, r.contrastive]) },
    { name: 'paper: with a margin', color: 'var(--s3)', marker: 'diamond', hollow: true, points: rows.map((r) => [r.alpha, r.contrastive_margin]) },
  ] : [];
  const l = live && Math.abs(live.c - c) < 1e-9 ? [
    { name: 'your run: dream only', color: 'var(--s2)', marker: 'circle', points: live.rows.map((r) => [r.alpha, r.dream]) },
    { name: 'your run: dream minus wake', color: 'var(--s1)', marker: 'square', points: live.rows.map((r) => [r.alpha, r.contrastive]) },
    { name: 'your run: with a margin', color: 'var(--s3)', marker: 'diamond', points: live.rows.map((r) => [r.alpha, r.contrastive_margin]) },
  ] : [];
  chart.update({ series: s.concat(l) });
  set('e4-chart-note', rows.length ? `Correlation c = ${c}. Hollow markers: paper. Filled: your run.` : `The paper ran c = 0 and c = 0.4. For c = ${c} only your own run is shown.`);
}
drawPaper();
runner($('#e4-sweep'), { status: $('#e4-sweep-status'), bar: $('#e4-sweep-bar') }, async (prog) => {
  const c = +getCorr();
  const rows = await job('e4', 'sweep', { alphas: [0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1.0, 1.5], corr: c, seeds: 2 }, prog);
  live = { c, rows }; drawPaper();
});
$('#e4-run').click();
