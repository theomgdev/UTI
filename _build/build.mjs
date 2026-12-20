// Builds the static site into the repository root (the "web" branch).
// Usage: node _build/build.mjs <path to a checkout of main>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, a, SITE, REPO, AUTHOR, PAPER } from './layout.mjs';
import { renderMarkdown, references } from './paper.mjs';
import { EXPERIMENTS, experimentPage, expUrl } from './labs.mjs';
import { homeBody, trBody, experimentsIndexBody, BIBTEX } from './home.mjs';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAIN = path.resolve(process.argv[2] || '../uti-main');
const read = (p) => fs.readFileSync(path.join(MAIN, p), 'utf8');
const write = (p, s) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

const person = { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.url, sameAs: [AUTHOR.github] };
const repoLD = { '@type': 'SoftwareSourceCode', '@id': `${REPO}#code`, name: 'UTI reference implementation and experiments', codeRepository: REPO, programmingLanguage: 'Python', runtimePlatform: 'NumPy, CPU', license: 'https://opensource.org/licenses/MIT', author: person, version: PAPER.version };
const articleLD = (abstract) => ({
  '@type': 'ScholarlyArticle', '@id': `${SITE}/paper/#article`, headline: PAPER.fullTitle, name: PAPER.fullTitle, alternativeHeadline: 'Unified Theory of Intelligence, second edition',
  author: person, datePublished: PAPER.date, dateModified: PAPER.modified, version: PAPER.version, inLanguage: 'en', url: `${SITE}/paper/`, mainEntityOfPage: `${SITE}/paper/`,
  abstract, keywords: PAPER.keywords.join(', '), image: `${SITE}/og/default.png`, license: 'https://opensource.org/licenses/MIT', isAccessibleForFree: true,
  isBasedOn: { '@type': 'ScholarlyArticle', name: 'Unified Theory of Intelligence: A Correlation-Based Neural Architecture for Autonomous General Intelligence', datePublished: '2025-08-28', url: `${SITE}/whitepaper-2025/`, author: person },
  publisher: person, about: ['Hebbian learning', 'Recurrent neural network', 'Associative memory', 'Continual learning', 'AI safety'].map((n) => ({ '@type': 'Thing', name: n })),
  workExample: repoLD, encoding: { '@type': 'MediaObject', contentUrl: `${SITE}/paper/uti-second-edition.pdf`, encodingFormat: 'application/pdf' }, citation: references(read('PAPER.md')).slice(0, 50),
});
const crumbs = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${url}` })) });
const ld = (...xs) => [{ '@context': 'https://schema.org', '@graph': xs }];

// ---------------- paper
const paperMd = read('PAPER.md');
const abstract = paperMd.split('## Abstract')[1].split('---')[0].trim().split('\n\n').map((p) => p.replace(/\*/g, '').replace(/`/g, '')).join(' ');
const shortAbstract = 'Every claim of the 2025 UTI whitepaper, tested with reproducible CPU experiments on recurrent networks of binary units and compared with forty years of Hebbian theory: kept, corrected or withdrawn.';
const runLinks = Object.fromEntries(EXPERIMENTS.map((e) => [e.sec, { href: expUrl(e), label: `Open the ${e.id} lab` }]));
const figureMap = (src) => a(`/assets/img/figures/${path.basename(src)}`);
const linkMap = (href) => {
  if (href.startsWith('archive/')) return a('/whitepaper-2025/');
  if (/^(experiments|results|figures|uti|tests)\//.test(href)) return `${REPO}/blob/main/${href}`;
  return href;
};
const paper = renderMarkdown(paperMd.replace(/^# .*\n/, '').replace(/^### .*\n/m, '').replace(/^\*\*Cahit Karahan\*\*.*\n/m, '').replace(/^\*Second edition\..*\n/m, ''), { figureMap, linkMap, runLinks, citations: true });
// anchors of results sections, for the labs
for (const e of EXPERIMENTS) { const h = paper.headings.find((x) => x.text.startsWith(e.sec + ' ')); if (h) e.anchor = h.id; }
const gpuAnchor = paper.headings.find((x) => x.text.startsWith('6.'))?.id;
const toc = (() => {
  let s = '<ol>'; let open = false;
  for (const h of paper.headings.filter((x) => x.depth === 2 || x.depth === 3)) {
    if (h.depth === 2) { if (open) { s += '</ol></li>'; open = false; } s += `<li><a href="#${h.id}">${h.text}</a>`; const next = paper.headings[paper.headings.indexOf(h) + 1]; if (next && next.depth === 3) { s += '<ol>'; open = true; } else s += '</li>'; }
    else s += `<li><a href="#${h.id}">${h.text.replace(/\s*\(E\d\)$/, '')}</a></li>`;
  }
  if (open) s += '</ol></li>';
  return s + '</ol>';
})();
const refs = references(paperMd);
const scholar = [
  ['citation_title', PAPER.fullTitle], ['citation_author', 'Karahan, Cahit'], ['citation_publication_date', '2026/12/20'], ['citation_online_date', '2026/12/20'],
  ['citation_language', 'en'], ['citation_pdf_url', `${SITE}/paper/uti-second-edition.pdf`], ['citation_abstract_html_url', `${SITE}/paper/`], ['citation_fulltext_html_url', `${SITE}/paper/`], ['citation_technical_report_institution', 'Independent Research'],
  ['citation_keywords', PAPER.keywords.join('; ')], ['DC.title', PAPER.fullTitle], ['DC.creator', 'Karahan, Cahit'], ['DC.date', PAPER.date], ['DC.language', 'en'],
  ...refs.map((r) => ['citation_reference', r]),
].map(([n, c]) => `<meta name="${n}" content="${c.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">`).join('\n');
const words = paperMd.split(/\s+/).length;
write('paper/index.html', layout({
  path: '/paper/', section: 'paper', katex: true, ogType: 'article', og: 'paper',
  title: `${PAPER.title}: A Second Look at the Unified Theory of Intelligence · Cahit Karahan`,
  ogTitle: `${PAPER.title} (paper)`, description: shortAbstract,
  extraMeta: scholar + `\n<meta property="article:published_time" content="${PAPER.date}">\n<meta property="article:author" content="${AUTHOR.url}">`,
  jsonld: ld(articleLD(abstract), repoLD, crumbs([['UTI', '/'], ['Paper', '/paper/']])),
  body: `<div class="paper-layout">
  <aside class="toc" aria-label="Contents">
    <button class="btn ghost small toc-toggle" type="button" aria-expanded="false">Contents</button>
    <p class="label" style="margin:0">Contents</p>
    ${toc}
    <div class="tools">
      <a href="${a('/experiments/')}">Run the experiments →</a>
      <a href="${a('/paper/uti-second-edition.pdf')}">PDF</a>
      <a href="${REPO}/blob/main/PAPER.md">Markdown source</a>
      <a href="${a('/cite.bib')}">BibTeX</a>
      <a href="${REPO}">Code and data</a>
    </div>
  </aside>
  <article class="paper">
    <p class="kicker">Second edition · v${PAPER.version}</p>
    <h1>${PAPER.title}</h1>
    <h3>${PAPER.subtitle}</h3>
    <div class="paper-meta"><span><a href="${AUTHOR.url}" rel="author">${AUTHOR.name}</a></span><span>Independent research</span><span><time datetime="${PAPER.date}">December 2026</time></span><span>about ${Math.round(words / 230)} min read</span></div>
    <p class="banner" style="border-color:var(--rule-2);background:var(--card)">The first edition (August 2025) is kept unchanged as <a href="${a('/whitepaper-2025/')}">the 2025 whitepaper</a>. Each result below links to a lab where you can run that experiment in your browser.</p>
    ${paper.html}
  </article>
</div>`,
}));

// ---------------- experiments
EXPERIMENTS.forEach((e, i) => {
  write(`experiments/${e.slug}/index.html`, layout({
    path: `/experiments/${e.slug}/`, section: 'experiments', og: e.id.toLowerCase(),
    title: `${e.id}: ${e.title} · UTI experiments`, ogTitle: `${e.title} (UTI ${e.id})`, description: e.description,
    jsonld: ld(
      { '@type': 'WebPage', '@id': `${SITE}/experiments/${e.slug}/`, name: `${e.id}: ${e.title}`, description: e.description, isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': `${SITE}/paper/#article` }, author: person, inLanguage: 'en' },
      { '@type': 'Dataset', name: `UTI experiment ${e.id} results: ${e.short}`, description: `${e.tldr} Raw results of experiments/${e.script}.py, reported in §${e.sec} of the paper.`, url: `${SITE}/experiments/${e.slug}/`, creator: person, license: 'https://opensource.org/licenses/MIT', isAccessibleForFree: true, keywords: PAPER.keywords.slice(0, 6), isBasedOn: `${REPO}/blob/main/experiments/${e.script}.py`, citation: `${SITE}/paper/`, distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `https://raw.githubusercontent.com/theomgdev/UTI/main/results/${e.script}.json` }], datePublished: PAPER.date },
      crumbs([['UTI', '/'], ['Experiments', '/experiments/'], [e.id, `/experiments/${e.slug}/`]]),
    ),
    body: experimentPage(e, i, EXPERIMENTS),
    modules: [`/assets/js/labs/${e.id.toLowerCase()}.js`],
  }));
});
write('experiments/index.html', layout({
  path: '/experiments/', section: 'experiments', og: 'experiments',
  title: 'Experiments you can run in your browser · UTI', description: 'Seven experiments on correlation-seeking networks, ported from Python to your browser: learning-rule drift, loop memory, weight budgets, the 7-70 rule, dream and wake, growth, and safety.',
  jsonld: ld({ '@type': 'CollectionPage', name: 'UTI experiments', url: `${SITE}/experiments/`, hasPart: EXPERIMENTS.map((e) => ({ '@type': 'WebPage', name: e.title, url: `${SITE}/experiments/${e.slug}/` })) }, crumbs([['UTI', '/'], ['Experiments', '/experiments/']])),
  body: experimentsIndexBody(EXPERIMENTS),
}));

// ---------------- home (en, tr)
const website = { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'UTI: Correlation-Seeking Networks, Put to the Test', url: `${SITE}/`, inLanguage: ['en', 'tr'], author: person };
let home = homeBody(EXPERIMENTS);
if (gpuAnchor) home = home.replaceAll('#6-what-i-could-not-test-and-what-needs-a-gpu', `#${gpuAnchor}`);
write('index.html', layout({
  path: '/', section: 'home', alternates: [['en', '/'], ['tr', '/tr/'], ['x-default', '/']],
  title: 'Correlation-Seeking Networks, Put to the Test · The Unified Theory of Intelligence, second edition',
  ogTitle: 'Correlation-seeking networks, put to the test',
  description: 'What if every neuron only asked "who fired with me a moment ago?" The UTI paper, second edition: every 2025 claim tested on a CPU, kept, fixed or thrown out. Run the experiments in your browser.',
  jsonld: ld(website, articleLD(abstract), repoLD, person),
  body: home, modules: ['/assets/js/labs/hero.js'],
}));
let tr = trBody(); if (gpuAnchor) tr = tr.replaceAll('#6-what-i-could-not-test-and-what-needs-a-gpu', `#${gpuAnchor}`);
write('tr/index.html', layout({
  path: '/tr/', lang: 'tr', section: 'home', alternates: [['en', '/'], ['tr', '/tr/'], ['x-default', '/']], og: 'tr',
  title: 'Korelasyon Arayan Ağlar, Sınavda · Birleşik Zekâ Teorisi (UTI), ikinci baskı',
  ogTitle: 'Korelasyon arayan ağlar, sınavda',
  description: 'Her nöron sadece "bir an önce benimle kim ateşlendi?" diye sorsa ne olur? UTI ikinci baskı: 2025 iddialarının hepsi CPU\'da test edildi, korundu, düzeltildi ya da atıldı. Deneyleri tarayıcında çalıştır.',
  jsonld: ld({ ...website, '@id': `${SITE}/tr/#website`, inLanguage: 'tr' }, crumbs([['UTI', '/tr/']])),
  body: tr, modules: ['/assets/js/labs/hero.js'],
}));

// ---------------- the 2025 whitepaper
const wp = renderMarkdown(read('archive/UTI-2025-whitepaper.md'), { figureMap, linkMap, citations: false });
write('whitepaper-2025/index.html', layout({
  path: '/whitepaper-2025/', section: 'paper', katex: false, ogType: 'article', og: 'whitepaper',
  title: 'Unified Theory of Intelligence: the original 2025 whitepaper · Cahit Karahan',
  description: 'The first edition of the Unified Theory of Intelligence (August 2025), kept unchanged. Its claims were tested, corrected or withdrawn in the second edition.',
  jsonld: ld({ '@type': 'ScholarlyArticle', headline: 'Unified Theory of Intelligence: A Correlation-Based Neural Architecture for Autonomous General Intelligence', author: person, datePublished: '2025-08-28', url: `${SITE}/whitepaper-2025/`, inLanguage: 'en', version: '1.0', workTranslation: undefined }, crumbs([['UTI', '/'], ['2025 whitepaper', '/whitepaper-2025/']])),
  body: `<div class="paper-layout" style="grid-template-columns:minmax(0,var(--measure))"><article class="paper">
  <p class="banner"><b>This is the first edition, from August 2025, kept unchanged.</b> It was written without a single experiment. Several of its claims turned out to be wrong, some were fixed, and the AGI and consciousness claims are withdrawn as claims and kept as vision. Read <a href="${a('/paper/')}">the second edition</a>, or see <a href="${a('/#results')}">what held and what broke</a>.</p>
  ${wp.html}
</article></div>`,
}));

// ---------------- 404
write('404.html', layout({
  path: '/404.html', section: '', robots: 'noindex', title: 'Not found · UTI', description: 'This page does not exist.',
  body: `<div class="wrap lab-hero" style="min-height:50vh"><p class="kicker">404</p><h1>This state is not a memory</h1><p class="tldr">The network settled somewhere that was never stored. Try <a href="${a('/')}">the start page</a>, <a href="${a('/paper/')}">the paper</a> or <a href="${a('/experiments/')}">the experiments</a>.</p></div>`,
}));

// ---------------- small files
write('cite.bib', BIBTEX + '\n');
const urls = ['/', '/tr/', '/paper/', '/paper/uti-second-edition.pdf', '/experiments/', ...EXPERIMENTS.map((e) => `/experiments/${e.slug}/`), '/whitepaper-2025/'];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${PAPER.modified}</lastmod>${u === '/' || u === '/tr/' ? `<xhtml:link rel="alternate" hreflang="en" href="${SITE}/"/><xhtml:link rel="alternate" hreflang="tr" href="${SITE}/tr/"/>` : ''}<priority>${u === '/' || u === '/paper/' ? '1.0' : u === '/whitepaper-2025/' ? '0.4' : '0.8'}</priority></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /_build/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('built', urls.length, 'pages into', OUT);
