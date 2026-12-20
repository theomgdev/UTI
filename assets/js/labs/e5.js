import { lineChart, barChart } from '../lib/plot.js';
import { $, job, runner, seg, set, data } from '../lib/ui.js';

const paper = await data('e5');
const NAMES = { binary: 'binary', graded: 'tanh', graded_steep: 'tanh ×4', hebb: 'centred Hebb', kernel: '2025 rule' };
const getUnit = seg('e5-unit'), getRule = seg('e5-rule'), getBudget = seg('e5-budget');
const colors = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--ochre)', 'var(--ink-2)'];
let runs = [];
const chartW = lineChart($('#e5-chart-w'), { height: 250, x: { min: 0, max: 4000, label: 'time step' }, xName: 'step', y: { min: 0.5, max: 1e8, log: true, label: '|W| (Frobenius norm)' }, series: [] });
function paperRow(c) { return paper.find((r) => r.unit === c.unit && r.rule === c.rule && r.scaling === c.scaling); }
runner($('#e5-run'), { status: $('#e5-run-status'), bar: $('#e5-run-bar') }, async (prog) => {
  const cfg = { unit: getUnit(), rule: getRule(), scaling: getBudget() === 'on' };
  const r = await job('e5', 'run', { ...cfg, seed: 300 }, prog);
  const name = `${NAMES[cfg.unit]}, ${NAMES[cfg.rule]}, ${cfg.scaling ? 'budget' : 'no budget'}`;
  runs = runs.filter((q) => q.name !== name).slice(-3).concat([{ name, r }]);
  chartW.update({ series: runs.map((q, i) => ({ name: q.name, color: colors[i], points: q.r.log.filter((p) => Number.isFinite(p.w_norm)).map((p) => [p.t, p.w_norm]) })) });
  const pr = paperRow(cfg);
  set('e5-sel', Number.isFinite(r.selectivity) ? r.selectivity.toFixed(2) : '–');
  set('e5-mem', Number.isFinite(r.memory) ? r.memory.toFixed(2) : 'weights overflowed');
  set('e5-sel-p', pr.selectivity.toFixed(2)); set('e5-mem-p', pr.memory.toFixed(2));
  set('e5-verdict', !cfg.scaling ? 'No budget: the recurrent weights keep growing until the input can no longer be heard.' : r.memory > 0.8 ? 'Sharp units on a budget: it hears the world and still remembers it.' : cfg.rule === 'kernel' ? 'The budget keeps it listening, but the drift of the 2025 rule leaves nothing to remember.' : 'It hears the input, but graded units make soft attractors and the memory blurs.');
});

// all twelve
const label = (r) => `${NAMES[r.unit]}\n${r.rule === 'hebb' ? 'Hebb' : '2025'}\n${r.scaling ? 'budget' : 'none'}`;
const groups = (rows, live) => rows.map((r) => ({ label: label(r), values: [
  { name: 'still hears its input', color: 'var(--s1)', value: (live ? live.find((q) => q.unit === r.unit && q.rule === r.rule && q.scaling === r.scaling) : r).selectivity, ref: live ? r.selectivity : null },
  { name: 'remembers with input off', color: 'var(--s3)', value: (live ? live.find((q) => q.unit === r.unit && q.rule === r.rule && q.scaling === r.scaling) : r).memory, ref: live ? r.memory : null },
] }));
const chartAll = barChart($('#e5-chart-all'), { height: 300, labelLines: 3, y: { min: -0.1, max: 1.05, label: 'overlap' }, groups: groups(paper), title: 'Paper (3 seeds, Python)' });
runner($('#e5-runall'), { status: $('#e5-runall-status'), bar: $('#e5-runall-bar') }, async (prog) => {
  const live = await job('e5', 'runAll', { seeds: 1 }, prog);
  chartAll.update({ groups: groups(paper, live), title: 'Your run (bars, 1 seed) against the paper (black ticks)', refName: 'paper' });
});

$('#e5-run').click();
