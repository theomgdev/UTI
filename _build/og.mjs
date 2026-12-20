// Social preview images (1200 x 630), drawn from real network states with ImageMagick MVG.
// Usage: node _build/og.mjs <dir with serif700full.ttf, mono400.ttf, mono500.ttf>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { makeRng, patterns, row, corrupt } from '../assets/js/lib/uti.js';
import { makeNet } from '../assets/js/compute/e1.js';
import { EXPERIMENTS } from './labs.mjs';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONTS = path.resolve(process.argv[2] || '/home/claude/ogfonts');
const PAPER_C = '#f3efe6', INK = '#17160f', MUTED = '#6b665a', OFF = '#e1d9c7', S1 = '#1f6fd1', S2 = '#d4541c', RULE = '#d6cebd';

function states(seed, P = 12, steps = 24) {
  const N = 256, rng = makeRng(seed);
  const seq = patterns(P, N, rng);
  const h = makeNet(seq, P, N, 'hebb'), k = makeNet(seq, P, N, 'kernel', 0.01);
  let xh = corrupt(row(seq, 0, N), 0.1, rng), xk = Float64Array.from(xh);
  for (let t = 0; t < steps; t++) { xh = h.step(xh); xk = k.step(xk); }
  return [xh, xk];
}
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
function wrap(text, max) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > max) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
function grid(x, ox, oy, cell, gap, on) {
  let s = '';
  for (let i = 0; i < x.length; i++) {
    const r = Math.floor(i / 16), c = i % 16;
    s += `fill '${x[i] > 0 ? on : OFF}' rectangle ${ox + c * (cell + gap)},${oy + r * (cell + gap)} ${ox + c * (cell + gap) + cell},${oy + r * (cell + gap) + cell}\n`;
  }
  return s;
}
function card({ file, kicker, title, foot, seed, labels = ['centred Hebb', '2025 rule'] }) {
  const [xh, xk] = states(seed);
  const lines = wrap(title, title.length > 60 ? 24 : 20);
  const size = lines.length > 3 ? 46 : 54;
  let m = `viewbox 0 0 1200 630\nfill '${PAPER_C}' rectangle 0,0 1200,630\n`;
  m += `fill '${INK}' rectangle 0,0 1200,8\n`;
  m += `font '${FONTS}/mono500.ttf' font-size 22 fill '${MUTED}' text 72,104 '${esc(kicker.toUpperCase())}'\n`;
  lines.forEach((l, i) => { m += `font '${FONTS}/serif700full.ttf' font-size ${size} fill '${INK}' text 72,${190 + i * (size * 1.16)} '${esc(l)}'\n`; });
  m += `fill '${RULE}' rectangle 72,520 610,521\n`;
  m += `font '${FONTS}/mono400.ttf' font-size 21 fill '${MUTED}' text 72,565 '${esc(foot)}'\n`;
  const cell = 13, gap = 2, gw = 16 * cell + 15 * gap; // 238
  const ox1 = 664, ox2 = 664 + gw + 22, oy = 150;
  m += grid(xh, ox1, oy, cell, gap, INK) + grid(xk, ox2, oy, cell, gap, INK);
  m += `fill '${S1}' rectangle ${ox1},${oy + gw + 18} ${ox1 + 14},${oy + gw + 32}\n` + `fill '${S2}' rectangle ${ox2},${oy + gw + 18} ${ox2 + 14},${oy + gw + 32}\n`;
  m += `font '${FONTS}/mono400.ttf' font-size 18 fill '${INK}' text ${ox1 + 22},${oy + gw + 31} '${esc(labels[0])}'\n`;
  m += `font '${FONTS}/mono400.ttf' font-size 18 fill '${INK}' text ${ox2 + 22},${oy + gw + 31} '${esc(labels[1])}'\n`;
  const tmp = path.join('/tmp', `og-${file}.mvg`);
  fs.writeFileSync(tmp, m);
  fs.mkdirSync(path.join(OUT, 'og'), { recursive: true });
  execFileSync('convert', ['-size', '1200x630', `mvg:${tmp}`, '-strip', '-colors', '64', `PNG8:${path.join(OUT, 'og', file + '.png')}`]);
}

const foot = 'theomgdev.github.io/UTI';
card({ file: 'default', kicker: 'UTI · second edition', title: 'Correlation-seeking networks, put to the test', foot, seed: 7 });
card({ file: 'paper', kicker: 'Paper · Cahit Karahan · 2026', title: 'Correlation-Seeking Networks, Put to the Test: A Second Look at the Unified Theory of Intelligence', foot: foot + '/paper', seed: 8 });
card({ file: 'experiments', kicker: 'Seven browser labs', title: 'Run every experiment of the paper in your browser', foot: foot + '/experiments', seed: 9 });
card({ file: 'tr', kicker: 'UTI · ikinci baskı', title: 'Korelasyon arayan ağlar, sınavda', foot: foot + '/tr', seed: 7, labels: ['merkezlenmiş Hebb', '2025 kuralı'] });
card({ file: 'whitepaper', kicker: 'First edition · August 2025', title: 'Unified Theory of Intelligence: the original whitepaper', foot: foot + '/whitepaper-2025', seed: 10 });
EXPERIMENTS.forEach((e, i) => card({ file: e.id.toLowerCase(), kicker: `Experiment ${e.id} · ${e.verdict[1]}`, title: e.title, foot: foot + '/experiments', seed: 20 + i }));

// favicons from the 3 x 3 logo
const logo = (s, pad) => { const c = (s - 2 * pad) / 3.6; let m = `viewbox 0 0 ${s} ${s}\nfill '${PAPER_C}' rectangle 0,0 ${s},${s}\n`; const on = [1, 0, 1, 0, 1, 0, 1, 1, 0]; on.forEach((v, i) => { const x = pad + (i % 3) * c * 1.3, y = pad + Math.floor(i / 3) * c * 1.3; m += v ? `fill '${INK}' stroke none rectangle ${x},${y} ${x + c},${y + c}\n` : `fill none stroke '${INK}' stroke-width ${Math.max(1, s / 36)} rectangle ${x + 0.5},${y + 0.5} ${x + c - 0.5},${y + c - 0.5}\n`; }); return m; };
for (const [f, s, pad] of [['favicon-32.png', 32, 4], ['apple-touch-icon.png', 180, 28]]) { const tmp = `/tmp/${f}.mvg`; fs.writeFileSync(tmp, logo(s, pad)); execFileSync('convert', ['-size', `${s}x${s}`, `mvg:${tmp}`, '-strip', path.join(OUT, f)]); }
fs.writeFileSync(path.join(OUT, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18"><style>rect{fill:#17160f}rect.o{fill:none;stroke:#17160f}@media (prefers-color-scheme:dark){rect{fill:#ece6d8}rect.o{fill:none;stroke:#ece6d8}}</style><rect x="0" y="0" width="5" height="5"/><rect class="o" x="7" y="0.5" width="4" height="4"/><rect x="13" y="0" width="5" height="5"/><rect class="o" x="0.5" y="7" width="4" height="4"/><rect x="6.5" y="6.5" width="5" height="5"/><rect class="o" x="13.5" y="7" width="4" height="4"/><rect x="0" y="13" width="5" height="5"/><rect x="6.5" y="13" width="5" height="5"/><rect class="o" x="13.5" y="13.5" width="4" height="4"/></svg>\n`);
console.log('og images written');
