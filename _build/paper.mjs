// Markdown (with $math$) to HTML for the paper and the 2025 whitepaper.
import { Marked } from 'marked';
import katex from 'katex';

export function slug(s) {
  return s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[*_`]/g, '').replace(/[^a-z0-9ğüşöçı\s.-]/gi, '').trim().replace(/[\s.]+/g, '-').replace(/-+/g, '-');
}

// opts: { base, figureMap(src)->url, linkMap(href)->href, runLinks: {sectionNumber: {href,label}}, citations: bool }
export function renderMarkdown(md, opts = {}) {
  const math = [];
  const keep = (tex, display) => { math.push(katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'ignore', output: 'htmlAndMathml' })); return `@@MATH${math.length - 1}@@`; };
  // protect fenced code
  const code = [];
  md = md.replace(/```[\s\S]*?```/g, (m) => { code.push(m); return `@@CODE${code.length - 1}@@`; });
  md = md.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => `\n\n${keep(t.trim(), true)}\n\n`);
  md = md.replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (_, pre, t) => pre + keep(t, false));
  md = md.replace(/@@CODE(\d+)@@/g, (_, i) => code[+i]);

  // figures: an image line followed by an italic caption line
  md = md.replace(/!\[([^\]]*)\]\(([^)]+)\)\n\*(Figure[^\n]+)\*/g, (_, alt, src, cap) => `@@FIG ${encodeURIComponent(JSON.stringify({ alt, src, cap }))}@@`);

  const headings = [];
  const marked = new Marked({ gfm: true });
  const used = new Set();
  marked.use({ renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      let id = slug(text); let k = 2; while (used.has(id)) id = `${slug(text)}-${k++}`; used.add(id);
      headings.push({ depth, id, text: text.replace(/<[^>]+>/g, '') });
      const anchor = depth > 1 && depth < 4 ? ` <a class="anchor" href="#${id}" aria-label="Link to this section">#</a>` : '';
      return `<h${depth} id="${id}">${text}${anchor}</h${depth}>\n`;
    },
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      const h = opts.linkMap ? opts.linkMap(href) : href;
      const ext = /^https?:/.test(h);
      return `<a href="${h}"${title ? ` title="${title}"` : ''}${ext ? ' rel="noopener"' : ''}>${text}</a>`;
    },
    image({ href, text }) { return `<img src="${opts.figureMap ? opts.figureMap(href) : href}" alt="${text}" loading="lazy">`; },
  } });
  let html = marked.parse(md);

  html = html.replace(/<p>@@FIG ([^@]+)@@<\/p>/g, (_, enc) => {
    const { alt, src, cap } = JSON.parse(decodeURIComponent(enc));
    const capHtml = marked.parseInline(cap);
    return `<figure><a href="${opts.figureMap(src)}"><img src="${opts.figureMap(src)}" alt="${(alt + ': ' + cap.replace(/[*$\\]/g, '')).replace(/"/g, '&quot;')}" loading="lazy" width="1300" height="480"></a><figcaption>${capHtml}</figcaption></figure>`;
  });

  // run-it boxes after the results headings
  if (opts.runLinks) for (const [sec, r] of Object.entries(opts.runLinks)) {
    const re = new RegExp(`(<h3 id="[^"]*">${sec.replace('.', '\\.')} [\\s\\S]*?</h3>\\n)`);
    html = html.replace(re, `$1<p class="run-it"><span>Run this experiment in your browser, with the paper's numbers beside yours.</span><a href="${r.href}">${r.label} →</a></p>\n`);
  }

  if (opts.citations) {
    // reference list ids
    html = html.replace(/(<h2 id="references">[\s\S]*?)<ol>/, '$1<ol class="refs">');
    let n = 0;
    html = html.replace(/<ol class="refs">([\s\S]*?)<\/ol>/, (m, inner) => '<ol class="refs">' + inner.replace(/<li>/g, () => `<li id="ref-${++n}">`) + '</ol>');
    // [1], [5, 6] in text (not inside the reference list)
    const [before, after] = html.split('<h2 id="references">');
    const linked = before.replace(/\[(\d+(?:,\s*\d+)*)\](?!\()/g, (_, list) => '[' + list.split(/,\s*/).map((d) => `<a class="cite" href="#ref-${d}">${d}</a>`).join(', ') + ']');
    html = linked + (after !== undefined ? '<h2 id="references">' + after : '');
    // DOIs and arXiv ids become links
    html = html.replace(/doi:(10\.[^\s<]+?)(?=[.,;]?(?:\s|<))/g, (_, d) => `<a href="https://doi.org/${d}" rel="noopener">doi:${d}</a>`);
    html = html.replace(/arXiv:(\d{4}\.\d{4,5})/g, (_, d) => `<a href="https://arxiv.org/abs/${d}" rel="noopener">arXiv:${d}</a>`);
  }
  html = html.replace(/@@MATH(\d+)@@/g, (_, i) => math[+i]);
  html = html.replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, '</table></div>');
  return { html, headings };
}

// plain-text references (for citation_reference meta tags)
export function references(md) {
  const sec = md.split('## References')[1] || '';
  return sec.split('\n').filter((l) => /^\d+\.\s/.test(l)).map((l) => l.replace(/^\d+\.\s+/, '').replace(/\*/g, '').trim());
}
