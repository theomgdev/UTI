export const SITE = 'https://theomgdev.github.io/UTI';
export const BASE = '/UTI';
export const REPO = 'https://github.com/theomgdev/UTI';
export const AUTHOR = { name: 'Cahit Karahan', url: 'https://theomgdev.github.io/', github: 'https://github.com/theomgdev' };
export const PAPER = {
  title: 'Correlation-Seeking Networks, Put to the Test',
  subtitle: 'A second look at the Unified Theory of Intelligence',
  fullTitle: 'Correlation-Seeking Networks, Put to the Test: A Second Look at the Unified Theory of Intelligence',
  date: '2026-12-20', version: '2.0.0', modified: '2026-12-20',
  keywords: ['Hebbian learning', 'recurrent neural networks', 'associative memory', 'sequence memory', 'continual learning', 'synaptic scaling', 'contrastive Hebbian learning', 'AI safety', 'data poisoning', 'Unified Theory of Intelligence'],
};
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
// Cache-busting version: a hash of every CSS and JS file the pages load.
function assetHash() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
  const h = createHash('sha256');
  const walk = (d) => {
    for (const f of readdirSync(d).sort()) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(css|js)$/.test(f)) h.update(f).update(readFileSync(p));
    }
  };
  walk(join(root, 'css'));
  walk(join(root, 'js'));
  return h.digest('hex').slice(0, 10);
}
export const VERSION = assetHash();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export const a = (p) => `${BASE}${p}`;

const LOGO = `<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="0" y="0" width="5" height="5" fill="currentColor"/><rect x="6.5" y="0" width="5" height="5" fill="none" stroke="currentColor" stroke-width="1"/><rect x="13" y="0" width="5" height="5" fill="currentColor"/><rect x="0" y="6.5" width="5" height="5" fill="none" stroke="currentColor" stroke-width="1"/><rect x="6.5" y="6.5" width="5" height="5" fill="currentColor"/><rect x="13" y="6.5" width="5" height="5" fill="none" stroke="currentColor" stroke-width="1"/><rect x="0" y="13" width="5" height="5" fill="currentColor"/><rect x="6.5" y="13" width="5" height="5" fill="currentColor"/><rect x="13" y="13" width="5" height="5" fill="none" stroke="currentColor" stroke-width="1"/></svg>`;
const SUN = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 0.8v2M8 13.2v2M0.8 8h2M13.2 8h2M2.9 2.9l1.4 1.4M11.7 11.7l1.4 1.4M2.9 13.1l1.4-1.4M11.7 4.3l1.4-1.4" stroke="currentColor" stroke-width="1.4"/><path d="M8 4.8a3.2 3.2 0 0 1 0 6.4z" fill="currentColor"/></svg>`;
const MENU = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.5"/></svg>`;

export function layout(p) {
  const lang = p.lang || 'en';
  const url = `${SITE}${p.path}`;
  const t = lang === 'tr'
    ? { skip: 'İçeriğe geç', paper: 'Makale', exps: 'Deneyler', cite: 'Atıf', theme: 'Açık veya koyu tema', menu: 'Menü', other: 'English', otherHref: a('/'), otherLang: 'en' }
    : { skip: 'Skip to content', paper: 'Paper', exps: 'Experiments', cite: 'Cite', theme: 'Switch light or dark theme', menu: 'Menu', other: 'Türkçe', otherHref: a('/tr/'), otherLang: 'tr' };
  const nav = [
    [a('/paper/'), t.paper, 'paper'],
    [a('/experiments/'), t.exps, 'experiments'],
    [lang === 'tr' ? a('/tr/#atif') : a('/#cite'), t.cite, 'cite'],
    [t.otherHref, t.other, 'lang'],
    [REPO, 'GitHub', 'gh'],
  ];
  const image = p.image || `${SITE}/og/${p.og || 'default'}.png`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}">
${p.alternates ? p.alternates.map(([l, h]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${h}">`).join('\n') : ''}
<meta name="author" content="${AUTHOR.name}">
<meta name="robots" content="${p.robots || 'index, follow, max-image-preview:large'}">
<meta name="theme-color" content="#f3efe6" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14130f" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="${p.ogType || 'website'}">
<meta property="og:site_name" content="UTI: Correlation-Seeking Networks">
<meta property="og:title" content="${esc(p.ogTitle || p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(p.imageAlt || 'Two grids of units replaying a loop: one keeps its pattern, one collapses into a single colour.')}">
<meta property="og:locale" content="${lang === 'tr' ? 'tr_TR' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.ogTitle || p.title)}">
<meta name="twitter:description" content="${esc(p.description)}">
<meta name="twitter:image" content="${image}">
${p.extraMeta || ''}
<link rel="icon" href="${a('/favicon.svg')}" type="image/svg+xml">
<link rel="icon" href="${a('/favicon-32.png')}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${a('/apple-touch-icon.png')}">
<link rel="preload" href="${a('/assets/fonts/source-serif-4-latin-400-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${a('/assets/fonts/source-serif-4-latin-700-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${a('/assets/css/site.css')}?v=${VERSION}">
${p.katex ? `<link rel="stylesheet" href="${a('/assets/katex/katex.min.css')}">` : ''}
<script>try{var t=localStorage.getItem('uti-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}
if(/[?&]debug/.test(location.search)){window.__err=[];addEventListener('error',function(e){__err.push(e.target&&e.target!==window&&(e.target.src||e.target.href)?'load failed: '+(e.target.src||e.target.href):e.message+' @ '+(e.filename||'')+':'+(e.lineno||''))},true);addEventListener('unhandledrejection',function(e){__err.push('promise: '+(e.reason&&e.reason.message||e.reason))});addEventListener('load',function(){setTimeout(function(){var d=document.createElement('pre');d.id='debug-errors';d.textContent='errors: '+(__err.length?__err.join('\\n'):'none');document.body.prepend(d)},5000)})}</script>
${(p.jsonld || []).map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="${lang === 'tr' ? a('/tr/') : a('/')}">${LOGO}<span>UTI</span><span class="sub">/ ${lang === 'tr' ? 'ikinci baskı' : 'second edition'}</span></a>
    <button class="icon-btn menu-btn" data-menu aria-expanded="false" aria-controls="nav" aria-label="${t.menu}">${MENU}</button>
    <nav class="nav" id="nav" aria-label="Main">
      ${nav.map(([h, l, k]) => `<a href="${h}"${p.section === k ? ' aria-current="page"' : ''}${k === 'lang' ? ` hreflang="${t.otherLang}" lang="${t.otherLang}"` : ''}${k === 'gh' ? ' rel="noopener"' : ''}>${l}</a>`).join('\n      ')}
      <button class="icon-btn" data-theme-toggle aria-label="${t.theme}">${SUN}</button>
    </nav>
  </div>
</header>
<main id="main">
${p.body}
</main>
${footer(lang)}
<script src="${a('/assets/js/site.js')}?v=${VERSION}" defer></script>
${(p.modules || []).map((m) => `<script type="module" src="${a(m)}?v=${VERSION}"></script>`).join('\n')}
</body>
</html>
`;
}

function footer(lang) {
  const tr = lang === 'tr';
  return `<footer class="site-footer">
  <div class="wrap">
    <div>
      <p>${tr ? 'Korelasyon Arayan Ağlar, Sınavda. Birleşik Zekâ Teorisi (UTI) ikinci baskı.' : 'Correlation-Seeking Networks, Put to the Test. The Unified Theory of Intelligence (UTI), second edition.'}</p>
      <p>${tr ? 'Yazan' : 'By'} <a href="${AUTHOR.url}">${AUTHOR.name}</a>. ${tr ? 'Kod ve metin MIT lisanslı.' : 'Code and text under the MIT license.'}</p>
    </div>
    <div>
      <h2>${tr ? 'Oku' : 'Read'}</h2>
      <ul>
        <li><a href="${a('/paper/')}">${tr ? 'Makale (İngilizce)' : 'The paper'}</a></li>
        <li><a href="${a('/experiments/')}">${tr ? 'Deneyler' : 'Experiments'}</a></li>
        <li><a href="${a('/whitepaper-2025/')}">${tr ? '2025 whitepaper' : 'The 2025 whitepaper'}</a></li>
        <li><a href="${tr ? a('/') : a('/tr/')}">${tr ? 'English' : 'Türkçe'}</a></li>
      </ul>
    </div>
    <div>
      <h2>${tr ? 'Kod' : 'Code'}</h2>
      <ul>
        <li><a href="${REPO}">${tr ? 'GitHub deposu' : 'GitHub repository'}</a></li>
        <li><a href="${REPO}/discussions">${tr ? 'Tartışmalar' : 'Discussions'}</a></li>
        <li><a href="${REPO}/issues">Issues</a></li>
        <li><a href="${a('/cite.bib')}">BibTeX</a></li>
      </ul>
    </div>
  </div>
</footer>`;
}
