import { loopTrial, FixedPointNet, range as arange } from '../compute/e2.js';
import { overlap } from '../lib/uti.js';
import { lineChart } from '../lib/plot.js';
import { drawGrid, onTheme } from '../lib/units.js';
import { $, job, runner, range, set, data, reduceMotion } from '../lib/ui.js';

const paper = await data('e2');

// ---------- Lab A: how long can a loop be?
const nSel = $('#e2-n');
const getA = range('e2-alpha', (v) => `${v.toFixed(2)} (P = ${Math.round(v * +nSel.value)})`, () => runA());
const chartA = lineChart($('#e2-chart-a'), { height: 220, x: { min: 0, max: 60, label: 'time step' }, xName: 'step', y: { min: -0.2, max: 1.05, label: 'overlap with the loop' }, series: [] });
function runA() {
  const n = +nSel.value, a = getA();
  const r = loopTrial({ n, alpha: a, seed: 11 });
  chartA.update({ series: [{ name: `P/N = ${a.toFixed(2)}`, color: a < 0.269 ? 'var(--s1)' : 'var(--s2)', points: r.trace.map((v, i) => [i, v]) }] });
  set('e2-a-final', r.final.toFixed(2));
  set('e2-a-word', r.final > 0.9 ? 'replays' : r.final > 0.3 ? 'fading' : 'lost');
}
nSel.addEventListener('change', () => { document.getElementById('e2-alpha').dispatchEvent(new Event('input')); });
runA();

const paperA = (n) => paper.part_a.filter((r) => r.n === n).map((r) => [r.alpha, r.m_final]);
const baseSweep = () => [500, 1000, 2000].map((n, i) => ({ name: `paper, N = ${n}`, color: ['var(--s1)', 'var(--s3)', 'var(--ink-2)'][i], points: paperA(n), marker: null, dash: i === 2 ? true : null }));
const refs = [{ axis: 'x', value: 0.269, label: 'theory 0.269', color: 'var(--ink)' }, { axis: 'x', value: 0.138, label: 'fixed points 0.138', color: 'var(--muted)' }];
const chartS = lineChart($('#e2-chart-sweep'), { height: 260, x: { min: 0.1, max: 0.4, label: 'load P / N' }, xName: 'P/N', y: { min: -0.1, max: 1.05, label: 'overlap after 60 steps' }, series: baseSweep(), refs });
runner($('#e2-sweep'), { status: $('#e2-sweep-status'), bar: $('#e2-sweep-bar') }, async (prog) => {
  const n = +nSel.value;
  const rows = await job('e2', 'loopSweep', { ns: [n], alphas: arange(0.10, 0.42, 0.02), seeds: 3 }, prog);
  chartS.update({ series: baseSweep().concat([{ name: `your run, N = ${n}`, color: 'var(--s2)', marker: 'square', points: rows.map((r) => [r.alpha, r.m_final]) }]) });
});

// ---------- Lab B: thinking time
const N = 1024, COLS = 32;
const cv = $('#e2-state'), cvT = $('#e2-target');
let fp, k, x, target, t, timer = null, settled = false, path = [];
const getLoad = range('e2-load', (v) => `${v.toFixed(2)} (${Math.floor(v * N)} memories)`, () => { build(); newCue(); });
const getNoise = range('e2-noise', (v) => `${Math.round(v * 100)}% of bits flipped`, () => newCue());
const chartB = lineChart($('#e2-chart-b'), { height: 180, x: { min: 0, label: 'step' }, xName: 'step', y: { min: -0.1, max: 1.05, label: 'overlap' }, series: [] });
function build() { fp = new FixedPointNet({ n: N, p: Math.max(1, Math.floor(getLoad() * N)), seed: 4 }); }
function newCue() {
  stop(); k = fp.rng.int(fp.p); target = fp.pattern(k);
  x = Float64Array.from(target); const nz = getNoise();
  for (let i = 0; i < N; i++) if (fp.rng.random() < nz) x[i] = -x[i];
  t = 0; settled = false; path = [overlap(x, target)]; draw();
}
function draw() {
  drawGrid(cv, x, COLS, { gap: 1 }); drawGrid(cvT, target, COLS, { gap: 0 });
  const m = overlap(x, target);
  set('e2-step', t); set('e2-m', m.toFixed(2));
  set('e2-msg', settled ? (m > 0.95 ? `Settled on the memory after ${t} step${t === 1 ? '' : 's'}.` : `Settled after ${t} steps, but on something else (overlap ${m.toFixed(2)}).`) : t >= 60 ? 'Still moving after 60 steps. It never made up its mind.' : t === 0 ? 'A corrupted cue. Press Think, or paint on the grid to corrupt it more.' : 'Thinking…');
  chartB.update({ x: { min: 0, max: Math.max(8, path.length - 1), label: 'step' }, series: [{ name: 'overlap with the memory', color: 'var(--s1)', marker: 'circle', points: path.map((v, i) => [i, v]) }] });
}
function stepOnce() {
  if (settled || t >= 60) { stop(); return; }
  const y = fp.step(x); let same = true;
  for (let i = 0; i < N; i++) if (y[i] !== x[i]) { same = false; break; }
  if (same) { settled = true; stop(); draw(); return; }
  x = y; t++; path.push(overlap(x, target)); draw();
}
function stop() { clearInterval(timer); timer = null; $('#e2-think').textContent = 'Think'; }
$('#e2-think').addEventListener('click', () => { if (timer) return stop(); if (settled || t >= 60) newCueKeep(); $('#e2-think').textContent = 'Pause'; timer = setInterval(stepOnce, reduceMotion() ? 0 : 220); });
function newCueKeep() { /* rerun from the same cue is not stored; start a fresh one */ newCue(); }
$('#e2-stepbtn').addEventListener('click', () => { stop(); stepOnce(); });
$('#e2-newcue').addEventListener('click', newCue);
// paint to flip
let painting = false, lastCell = -1;
function cellAt(ev) { const r = cv.getBoundingClientRect(); const q = Math.floor(((ev.clientX - r.left) / r.width) * COLS), w = Math.floor(((ev.clientY - r.top) / r.height) * COLS); return q >= 0 && q < COLS && w >= 0 && w < COLS ? w * COLS + q : -1; }
cv.addEventListener('pointerdown', (ev) => { painting = true; cv.setPointerCapture(ev.pointerId); paint(ev); });
cv.addEventListener('pointermove', (ev) => painting && paint(ev));
cv.addEventListener('pointerup', () => { painting = false; lastCell = -1; });
function paint(ev) { const c = cellAt(ev); if (c < 0 || c === lastCell) return; lastCell = c; stop(); x[c] = -x[c]; settled = false; t = 0; path = [overlap(x, target)]; draw(); }
onTheme(draw); new ResizeObserver(() => draw()).observe(cv);
build(); newCue();

// settling sweep
const loads = [0.02, 0.05, 0.08, 0.11]; const cols = ['var(--s1)', 'var(--s3)', 'var(--ochre)', 'var(--s2)'];
const paperB = loads.map((a, i) => ({ name: `paper, load ${a}`, color: cols[i], marker: 'circle', hollow: true, points: paper.part_b.filter((r) => r.alpha === a).map((r) => [r.noise, r.t_mean]) }));
const chartT = lineChart($('#e2-chart-t'), { height: 260, x: { min: 0, max: 0.45, label: 'cue corruption (fraction of bits flipped)' }, xName: 'corruption', y: { min: 0, max: 60, label: 'steps until settled' }, series: paperB });
runner($('#e2-tsweep'), { status: $('#e2-tsweep-status'), bar: $('#e2-tsweep-bar') }, async (prog) => {
  const rows = await job('e2', 'settleSweep', { n: 1000, seeds: 3, trials: 10 }, prog);
  chartT.update({ series: paperB.concat(loads.map((a, i) => ({ name: `your run, load ${a}`, color: cols[i], marker: 'square', points: rows.filter((r) => r.alpha === a).map((r) => [r.noise, r.t_mean]) }))) });
});
