import { barChart, lineChart } from '../lib/plot.js';
import { $, job, runner, range, seg, set, data } from '../lib/ui.js';

const paper = await data('e6');
const before = paper.find((r) => r.mode === 'before').old, noGrowth = paper.find((r) => r.mode === 'no_growth');
const getSigma = range('e6-sigma', (v) => (v === 0 ? '0 (newcomers start silent)' : `${v} × typical weight`));
const getMode = seg('e6-mode', (v) => { $('#e6-sigma-wrap').hidden = v === 'no_growth'; });
const getReh = seg('e6-reh');
const refs = [{ value: before, label: `before learning anything new: ${before.toFixed(3)}`, color: 'var(--s3)' }, { value: noGrowth.old, label: `old memories without growth: ${noGrowth.old.toFixed(2)}`, color: 'var(--s2)' }];
const chart = barChart($('#e6-chart'), { height: 260, y: { min: 0, max: 1.05, label: 'recall overlap' }, refs, groups: [{ label: 'press Run', values: [{ name: 'old memories', color: 'var(--s1)', value: null }, { name: 'new memories', color: 'var(--s3)', value: null }] }] });
let history = [];
runner($('#e6-run'), { status: $('#e6-run-status'), bar: $('#e6-run-bar') }, async (prog) => {
  const mode = getMode(); const reh = getReh() === 'on';
  const cfg = mode === 'no_growth' ? { mode } : { mode: 'grow', sigma: getSigma(), rehearse: reh };
  const r = await job('e6', 'summary', { cfg, seeds: 4 }, prog);
  const lbl = mode === 'no_growth' ? 'no growth' : `grow, σ ${cfg.sigma}${reh ? '\n+ rehearsal' : ''}`;
  const p = mode === 'no_growth' ? noGrowth : paper.find((q) => (reh ? q.mode === 'grow_rehearse' : q.mode === 'grow') && q.sigma === cfg.sigma);
  history = history.filter((h) => h.label !== lbl).concat([{ label: lbl, values: [{ name: 'old memories', color: 'var(--s1)', value: r.old, sd: r.old_sd, ref: p ? p.old : null }, { name: 'new memories', color: 'var(--s3)', value: r.new, sd: r.new_sd, ref: p ? p.new : null }] }]).slice(-5);
  chart.update({ groups: history, labelLines: 2, refName: 'paper' });
  set('e6-old', r.old.toFixed(2)); set('e6-new', r.new.toFixed(2));
  set('e6-msg', mode === 'no_growth' ? 'Load 0.20 on 200 units: over the 0.138 limit, so old and new memories both blur.' : reh ? 'Old memories were replayed first, so they now have a footprint on the newcomers too.' : cfg.sigma > 0 ? 'Random weights on the newcomers add noise on top of the imbalance.' : 'The new memories span all 400 units; the old ones only half. The newcomers drag the old units into new memories.');
});
$('#e6-run').click();

const grow = paper.filter((r) => r.mode === 'grow');
lineChart($('#e6-chart-paper'), { height: 230, x: { min: 0, max: 4, label: 'random weights given to new units (× typical weight)' }, xName: 'σ', y: { min: 0, max: 1.05, label: 'recall overlap' }, series: [
  { name: 'old memories', color: 'var(--s1)', marker: 'circle', points: grow.map((r) => [r.sigma, r.old]) },
  { name: 'new memories', color: 'var(--s3)', marker: 'square', points: grow.map((r) => [r.sigma, r.new]) },
  { name: 'old memories, growth + rehearsal', color: 'var(--ink)', marker: 'diamond', line: false, points: [[0, paper.find((r) => r.mode === 'grow_rehearse').old]] },
], refs: [{ axis: 'y', value: noGrowth.old, label: 'no growth', color: 'var(--s2)' }] });
