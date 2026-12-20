// Landing demo: the same loop stored two ways, replayed side by side.
import { makeRng, patterns, row, corrupt, overlap, mean } from '../lib/uti.js';
import { makeNet } from '../compute/e1.js';
import { drawGrid, onTheme } from '../lib/units.js';
import { reduceMotion } from '../lib/ui.js';

const root = document.getElementById('hero-demo');
if (root) {
  const N = 256, COLS = 16;
  const cvH = root.querySelector('[data-net="hebb"]'), cvK = root.querySelector('[data-net="kernel"]');
  const slider = root.querySelector('#hero-p'), out = root.querySelector('output[for="hero-p"]');
  const playBtn = root.querySelector('[data-play]'), newBtn = root.querySelector('[data-new]');
  const rd = { hm: root.querySelector('[data-r="hebb-m"]'), km: root.querySelector('[data-r="kernel-m"]'), hb: root.querySelector('[data-r="hebb-bar"]'), kb: root.querySelector('[data-r="kernel-bar"]'), step: root.querySelector('[data-r="step"]'), verdict: root.querySelector('[data-r="verdict"]') };
  const TR = root.lang === 'tr';
  const T = TR ? { step: (t, k, P) => `adım ${t} · örüntü ${k} / ${P}`, start: '%10\'u bozulmuş bir ipucundan başlıyor…', both: 'İki ağ da döngüyü tekrar oynatıyor.', collapsed: (p) => `2025 kuralı çöktü: birimlerin %${p}'i birbiriyle aynı.`, lost: '2025 kuralı döngüyü kaybetti.', play: 'Oynat', pause: 'Duraklat' }
    : { step: (t, k, P) => `step ${t} · pattern ${k} of ${P}`, start: 'Starting from a 10% corrupted cue…', both: 'Both networks are replaying the loop.', collapsed: (p) => `The 2025 rule has collapsed: ${p}% of its units agree with each other.`, lost: 'The 2025 rule has lost the loop.', play: 'Play', pause: 'Pause' };
  let seed = 7, P, seq, nets, xs, t, timer = null, playing = !reduceMotion();

  function build() {
    P = +slider.value; out.textContent = P;
    const rng = makeRng(seed * 101 + P);
    seq = patterns(P, N, rng);
    nets = { hebb: makeNet(seq, P, N, 'hebb'), kernel: makeNet(seq, P, N, 'kernel', 0.01) };
    const x0 = corrupt(row(seq, 0, N), 0.1, rng);
    xs = { hebb: Float64Array.from(x0), kernel: Float64Array.from(x0) };
    t = 0; draw();
  }
  function draw() {
    const target = row(seq, t % P, N);
    const mh = overlap(xs.hebb, target), mk = overlap(xs.kernel, target);
    drawGrid(cvH, xs.hebb, COLS); drawGrid(cvK, xs.kernel, COLS);
    rd.hm.textContent = mh.toFixed(2); rd.km.textContent = mk.toFixed(2);
    rd.hb.style.width = `${Math.max(0, mh) * 100}%`; rd.kb.style.width = `${Math.max(0, mk) * 100}%`;
    rd.step.textContent = T.step(t, (t % P) + 1, P);
    const cons = Math.abs(mean(xs.kernel));
    const verdict = t < 3 ? T.start : mk > 0.9 ? T.both : cons > 0.9 ? T.collapsed(Math.round(((1 + cons) / 2) * 100)) : T.lost;
    if (rd.verdict.textContent !== verdict) rd.verdict.textContent = verdict;
  }
  function tick() { xs.hebb = nets.hebb.step(xs.hebb); xs.kernel = nets.kernel.step(xs.kernel); t++; draw(); }
  function setPlay(on) { playing = on; playBtn.textContent = on ? T.pause : T.play; playBtn.setAttribute('aria-pressed', on); clearInterval(timer); if (on && visible && !document.hidden) timer = setInterval(tick, 260); }
  slider.addEventListener('input', () => { build(); });
  newBtn.addEventListener('click', () => { seed++; build(); });
  playBtn.addEventListener('click', () => setPlay(!playing));
  root.querySelector('[data-step]').addEventListener('click', () => { setPlay(false); tick(); });
  onTheme(draw);
  new ResizeObserver(() => draw()).observe(cvH);
  let visible = false;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    setPlay(playing);
  }).observe(root);
  document.addEventListener('visibilitychange', () => setPlay(playing));
  build(); setPlay(playing);
}
