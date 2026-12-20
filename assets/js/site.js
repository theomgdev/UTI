// Theme toggle, mobile menu, copy buttons, paper table of contents.
(() => {
  const root = document.documentElement;
  const btn = document.querySelector('[data-theme-toggle]');
  if (btn) btn.addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('uti-theme', root.dataset.theme); } catch (e) {}
    window.dispatchEvent(new Event('uti:theme'));
  });
  const menu = document.querySelector('[data-menu]'); const nav = document.querySelector('.nav');
  if (menu && nav) menu.addEventListener('click', () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const src = document.querySelector(b.dataset.copy); if (!src) return;
    try { await navigator.clipboard.writeText(src.innerText.trim()); const t = b.textContent; b.textContent = 'Copied'; setTimeout(() => (b.textContent = t), 1400); } catch (e) { b.textContent = 'Select and copy'; }
  }));
  // clickable ledger rows
  document.querySelectorAll('tr.row-link').forEach((tr) => tr.addEventListener('click', (e) => { if (e.target.closest('a')) return; const a = tr.querySelector('a[href]'); if (a) location.href = a.href; }));
  // paper TOC: scroll spy + mobile toggle
  const toc = document.querySelector('.toc');
  if (toc) {
    const tg = toc.querySelector('.toc-toggle'); if (tg) tg.addEventListener('click', () => { const o = toc.classList.toggle('open'); tg.setAttribute('aria-expanded', o); });
    const links = [...toc.querySelectorAll('a[href^="#"]')]; const map = new Map(links.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const heads = [...document.querySelectorAll('article.paper h2[id], article.paper h3[id]')].filter((h) => map.has(h.id));
    let cur = null;
    const io = new IntersectionObserver(() => {
      let best = heads[0];
      for (const h of heads) if (h.getBoundingClientRect().top < 120) best = h;
      if (best && best !== cur) { cur = best; links.forEach((a) => a.classList.remove('active')); map.get(best.id)?.classList.add('active'); }
    }, { rootMargin: '0px 0px -70% 0px', threshold: [0, 1] });
    heads.forEach((h) => io.observe(h));
  }
})();
