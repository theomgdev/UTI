// Run after build.mjs. Uses local fonts, local Chrome and the same SVG as the home page.
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { AUTHOR, LOGO, PAPER } from './layout.mjs';
import { EXPERIMENTS } from './labs.mjs';
import { diagram } from './loops.mjs';

const base = new URL('../', import.meta.url);
const target = path => fileURLToPath(new URL(path, base));
const cards = [
  ['default', 'Unified Theory of Intelligence', 'How much can a network remember?'],
  ['tr', 'Birleşik Zekâ Teorisi', 'Bir ağ ne kadar hatırlar?'],
  ['paper', 'UTI · Second edition', PAPER.title],
  ['experiments', 'UTI · Browser labs', 'Seven experiments you can run here'],
  ['whitepaper', 'UTI · August 2025', 'Unified Theory of Intelligence', 'Original whitepaper'],
  ...EXPERIMENTS.map(e => [e.id.toLowerCase(), `UTI · Experiment ${e.id}`, e.title, e.key]),
];
mkdirSync(target('og'), { recursive: true });
const browser = await chromium.launch({channel: 'chrome'});
try {
  const page = await browser.newPage({viewport:{width:1200,height:630},colorScheme:'light'});
  // Use a local file origin for the font requests.
  const origin = new URL('index.html', base).href;
  await page.route(origin, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(origin);
  for (const [key, kicker, title, note] of cards) {
    const tr = key === 'tr';
    await page.setContent(`<!doctype html><html lang="${tr ? 'tr' : 'en'}"><meta charset="utf-8">
      <link href="assets/css/site.css" rel="stylesheet">
      <style>
      body{display:grid;grid-template-columns:1fr 520px;align-items:center;padding:0 64px;height:630px;gap:36px}
      .brand{font-size:24px;position:absolute;top:46px;gap:16px}.brand svg{width:68px;height:38px}
      small{position:absolute;bottom:50px;font:500 20px var(--mono)}.kicker{font-size:18px}
      h1{font-size:${title.length > 38 ? 65 : 76}px;line-height:1.04;letter-spacing:-.05em}
      h1 span{color:var(--spot)}.plate figcaption{display:none}
      .key{font:650 45px/1.2 var(--sans);padding:22px 0;border-block:2px solid;letter-spacing:-.03em;color:var(--link)}
      </style>
      <div class="brand">${LOGO}${AUTHOR.name}</div>
      <div><p class="kicker">${kicker}</p><h1>${title.replace('?', '<span>?</span>')}</h1></div>
      ${note ? `<div class="key">${note}</div>` : diagram(tr)}
      <small>theomgdev.github.io/UTI</small></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({path:target(`og/${key}.png`)});
  }
  await page.setViewportSize({width:32,height:32});
  await page.setContent('<style>body{margin:0}</style><img width="32" height="32" src="favicon.svg">');
  await page.screenshot({path:target('favicon-32.png'),omitBackground:true});
} finally {
  await browser.close();
}
