// Small SVG charts: line/scatter with log axes, bars. Hover crosshair + tooltip,
// legend, and a data table for every chart. Colours come from CSS variables.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  let style = '';
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    if ((k === 'fill' || k === 'stroke') && String(v).includes('var(')) style += `${k}:${v};`;
    else e.setAttribute(k, v);
  }
  if (style) e.setAttribute('style', style);
  if (parent) parent.appendChild(e);
  return e;
};
export const fmt = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v) ? '–' : Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : (+v).toFixed(d));

function scale({ min, max, log }, a, b) {
  if (log) { const l0 = Math.log10(min), l1 = Math.log10(max); return (v) => a + ((Math.log10(Math.max(v, 1e-12)) - l0) / (l1 - l0)) * (b - a); }
  return (v) => a + ((v - min) / (max - min || 1)) * (b - a);
}
function ticks({ min, max, log, ticks: given }) {
  if (given) return given;
  if (log) {
    const out = []; const lo = Math.floor(Math.log10(min)), hi = Math.ceil(Math.log10(max));
    for (let e = lo; e <= hi; e++) for (const m of hi - lo <= 3 ? [1, 2, 5] : [1]) { const v = m * 10 ** e; if (v >= min * 0.999 && v <= max * 1.001) out.push(v); }
    return out;
  }
  const span = max - min; const raw = span / 5; const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= 6);
  const out = []; for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}
const tickFmt = (v) => (Math.abs(v) >= 1000 ? (v >= 1e6 ? v / 1e6 + 'M' : v >= 1e3 ? v / 1e3 + 'k' : v) : +v.toFixed(3));

function dashFor(s) { return s.dash === 'dot' ? '1.5 3' : s.dash ? '5 4' : null; }

function legendHTML(series) {
  return series.filter((s) => s.name && !s.noLegend).map((s) => {
    const d = dashFor(s);
    const line = s.line !== false ? `<line x1="1" y1="5" x2="21" y2="5" style="stroke:${s.color}" stroke-width="2" ${d ? `stroke-dasharray="${d}"` : ''}/>` : '';
    const mk = s.marker ? markerSVG(s.marker, 11, 5, s.color, s.hollow) : '';
    return `<span><svg viewBox="0 0 22 10" aria-hidden="true">${line}${mk}</svg>${s.name}</span>`;
  }).join('');
}
function markerSVG(kind, x, y, color, hollow) {
  const st = `style="fill:${hollow ? 'var(--card)' : color};stroke:${color}" stroke-width="1.5"`;
  if (kind === 'square') return `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" ${st}/>`;
  if (kind === 'diamond') return `<path d="M${x} ${y - 4.5}L${x + 4.5} ${y}L${x} ${y + 4.5}L${x - 4.5} ${y}Z" ${st}/>`;
  return `<circle cx="${x}" cy="${y}" r="3.6" ${st}/>`;
}

// opts: { height, x:{min,max,log,label,ticks,fmt}, y:{...}, series:[{name,color,points:[[x,y]],dash,marker,hollow,line,band:[[x,lo,hi]]}], refs:[{axis,value,label,color,dash}], title, xName, yName }
export function lineChart(container, opts) {
  container.classList.add('chart');
  const render = () => {
    const W = Math.max(280, container.clientWidth || 560); const H = opts.height || Math.round(Math.min(340, Math.max(220, W * 0.6)));
    const m = { l: 46, r: 14, t: 10, b: 40 };
    container.innerHTML = '';
    if (opts.title) { const t = document.createElement('p'); t.className = 'chart-title'; t.textContent = opts.title; container.appendChild(t); }
    const leg = document.createElement('div'); leg.className = 'legend'; leg.innerHTML = legendHTML(opts.series); container.appendChild(leg);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.aria || opts.title || 'chart' });
    container.appendChild(svg);
    const all = opts.series.flatMap((s) => s.points.concat((s.band || []).flatMap((b) => [[b[0], b[1]], [b[0], b[2]]]))).filter((p) => p[1] !== null && Number.isFinite(p[1]));
    if (!all.length) all.push([0, 0], [1, 1]);
    const xr = { ...opts.x }; const yr = { ...opts.y };
    if (xr.min === undefined) xr.min = Math.min(...all.map((p) => p[0]));
    if (xr.max === undefined) xr.max = Math.max(...all.map((p) => p[0]));
    if (yr.min === undefined) yr.min = Math.min(...all.map((p) => p[1]));
    if (yr.max === undefined) yr.max = Math.max(...all.map((p) => p[1]));
    if (xr.min === xr.max) { xr.min -= 1; xr.max += 1; }
    if (yr.min === yr.max) { yr.min -= 1; yr.max += 1; }
    const sx = scale(xr, m.l, W - m.r), sy = scale(yr, H - m.b, m.t);
    const g = el('g', {}, svg);
    const grid = el('g', { class: 'grid' }, g);
    for (const v of ticks(yr)) { el('line', { x1: m.l, x2: W - m.r, y1: sy(v), y2: sy(v) }, grid); el('text', { x: m.l - 6, y: sy(v) + 3.5, 'text-anchor': 'end' }, g).textContent = (yr.fmt || tickFmt)(v); }
    for (const v of ticks(xr)) { el('line', { x1: sx(v), x2: sx(v), y1: m.t, y2: H - m.b }, grid); el('text', { x: sx(v), y: H - m.b + 15, 'text-anchor': 'middle' }, g).textContent = (xr.fmt || tickFmt)(v); }
    el('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, stroke: 'var(--rule-2)' }, g);
    if (xr.label) el('text', { x: (m.l + W - m.r) / 2, y: H - 6, 'text-anchor': 'middle', class: 'axis-label' }, g).textContent = xr.label;
    if (yr.label) el('text', { x: 12, y: (m.t + H - m.b) / 2, 'text-anchor': 'middle', class: 'axis-label', transform: `rotate(-90 12 ${(m.t + H - m.b) / 2})` }, g).textContent = yr.label;
    for (const r of opts.refs || []) {
      const c = r.color || 'var(--muted)';
      if (r.axis === 'x') { const x = sx(r.value); el('line', { x1: x, x2: x, y1: m.t, y2: H - m.b, stroke: c, 'stroke-dasharray': '2 3' }, g); if (r.label) el('text', { x: x + 4, y: m.t + 10, class: 'ref-label', fill: c }, g).textContent = r.label; }
      else if (r.axis === 'y') { const y = sy(r.value); el('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, stroke: c, 'stroke-dasharray': '2 3' }, g); if (r.label) el('text', { x: W - m.r - 2, y: y - 4, 'text-anchor': 'end', class: 'ref-label', fill: c }, g).textContent = r.label; }
      else if (r.fn) { const pts = []; const n = 60; for (let i = 0; i <= n; i++) { const x = xr.log ? xr.min * (xr.max / xr.min) ** (i / n) : xr.min + ((xr.max - xr.min) * i) / n; const y = r.fn(x); if (y >= yr.min && y <= yr.max) pts.push(`${sx(x)},${sy(y)}`); } if (pts.length) el('polyline', { points: pts.join(' '), fill: 'none', stroke: c, 'stroke-dasharray': '1.5 3', 'stroke-width': 1.5 }, g); if (r.label && pts.length) { const [lx, ly] = pts[pts.length - 1].split(','); el('text', { x: +lx - 4, y: +ly - 6, 'text-anchor': 'end', class: 'ref-label', fill: c }, g).textContent = r.label; } }
    }
    for (const s of opts.series) {
      const pts = s.points.filter((p) => p[1] !== null && Number.isFinite(p[1]));
      if (s.band && s.band.length) {
        const up = s.band.map((b) => `${sx(b[0])},${sy(Math.min(b[2], yr.max))}`), dn = s.band.slice().reverse().map((b) => `${sx(b[0])},${sy(Math.max(b[1], yr.min))}`);
        el('polygon', { points: up.concat(dn).join(' '), fill: s.color, 'fill-opacity': 0.12, stroke: 'none' }, g);
      }
      if (s.line !== false && pts.length > 1) el('polyline', { points: pts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(' '), fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-dasharray': dashFor(s), 'stroke-linejoin': 'round' }, g);
      if (s.marker) for (const p of pts) g.insertAdjacentHTML('beforeend', markerSVG(s.marker, sx(p[0]), sy(p[1]), s.color, s.hollow));
    }
    // hover
    const tip = document.createElement('div'); tip.className = 'tip'; container.appendChild(tip);
    const cross = el('line', { class: 'crosshair', y1: m.t, y2: H - m.b, visibility: 'hidden' }, svg);
    const xs = [...new Set(opts.series.flatMap((s) => s.points.map((p) => p[0])))].sort((a, b) => a - b);
    const move = (ev) => {
      const r = svg.getBoundingClientRect(); const px = ((ev.clientX - r.left) / r.width) * W;
      if (px < m.l - 10 || px > W - m.r + 10 || !xs.length) return hide();
      let best = xs[0], bd = Infinity; for (const x of xs) { const d = Math.abs(sx(x) - px); if (d < bd) { bd = d; best = x; } }
      const rows = opts.series.filter((s) => s.name).map((s) => { const p = s.points.find((q) => q[0] === best); return p && p[1] !== null ? `<div><i style="background:${s.color}"></i>${s.name}: ${(opts.y.tipFmt || ((v) => fmt(v, 3)))(p[1])}</div>` : ''; }).join('');
      if (!rows) return hide();
      cross.setAttribute('x1', sx(best)); cross.setAttribute('x2', sx(best)); cross.setAttribute('visibility', 'visible');
      tip.innerHTML = `<div>${opts.xName || xr.label || 'x'} = ${(opts.x.tipFmt || ((v) => fmt(v, 3)))(best)}</div>${rows}`;
      tip.style.left = `${(sx(best) / W) * r.width}px`; tip.style.top = `${svg.offsetTop + 8}px`; tip.classList.add('on');
    };
    const hide = () => { cross.setAttribute('visibility', 'hidden'); tip.classList.remove('on'); };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerleave', hide);
    // table
    const det = document.createElement('details'); det.className = 'data';
    const named = opts.series.filter((s) => s.name && s.points.length);
    det.innerHTML = `<summary>Numbers</summary><div class="table-scroll"><table><thead><tr><th>${opts.xName || xr.label || 'x'}</th>${named.map((s) => `<th>${s.name}</th>`).join('')}</tr></thead><tbody>${xs.map((x) => `<tr><td>${fmt(x, 3)}</td>${named.map((s) => { const p = s.points.find((q) => q[0] === x); return `<td>${p ? fmt(p[1], 3) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
    container.appendChild(det);
  };
  render();
  if (!container._ro) { let w = container.clientWidth; container._ro = new ResizeObserver(() => { if (Math.abs(container.clientWidth - w) > 8) { w = container.clientWidth; container._render(); } }); container._ro.observe(container); }
  container._render = render;
  return { update(o) { Object.assign(opts, o); render(); } };
}

// opts: { height, groups:[{label, values:[{name, value, sd, color, ref}]}], y:{min,max,label}, refs:[{value,label}] }
export function barChart(container, opts) {
  container.classList.add('chart');
  const render = () => {
    const W = Math.max(280, container.clientWidth || 560); const H = opts.height || 260;
    const m = { l: 40, r: 8, t: 10, b: opts.labelLines ? 16 + 12 * opts.labelLines : 44 };
    container.innerHTML = '';
    if (opts.title) { const t = document.createElement('p'); t.className = 'chart-title'; t.textContent = opts.title; container.appendChild(t); }
    const names = []; const colors = {};
    opts.groups.forEach((gr) => gr.values.forEach((v) => { if (!names.includes(v.name)) { names.push(v.name); colors[v.name] = v.color; } }));
    const leg = document.createElement('div'); leg.className = 'legend';
    leg.innerHTML = names.map((n) => `<span><svg viewBox="0 0 22 10" aria-hidden="true"><rect x="5" y="1" width="12" height="8" style="fill:${colors[n]}"/></svg>${n}</span>`).join('') + (opts.refName ? `<span><svg viewBox="0 0 22 10" aria-hidden="true"><line x1="3" y1="5" x2="19" y2="5" style="stroke:var(--ink)" stroke-width="2"/></svg>${opts.refName}</span>` : '');
    container.appendChild(leg);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.aria || opts.title || 'bar chart' }); container.appendChild(svg);
    const yr = { min: 0, max: 1, ...opts.y }; const sy = scale(yr, H - m.b, m.t);
    const g = el('g', {}, svg); const grid = el('g', { class: 'grid' }, g);
    for (const v of ticks(yr)) { el('line', { x1: m.l, x2: W - m.r, y1: sy(v), y2: sy(v) }, grid); el('text', { x: m.l - 6, y: sy(v) + 3.5, 'text-anchor': 'end' }, g).textContent = tickFmt(v); }
    if (yr.label) el('text', { x: 11, y: (m.t + H - m.b) / 2, 'text-anchor': 'middle', class: 'axis-label', transform: `rotate(-90 11 ${(m.t + H - m.b) / 2})` }, g).textContent = yr.label;
    const gw = (W - m.l - m.r) / opts.groups.length; const inner = gw * 0.72; const gap = 2;
    const tip = document.createElement('div'); tip.className = 'tip'; container.appendChild(tip);
    opts.groups.forEach((gr, gi) => {
      const x0 = m.l + gi * gw + (gw - inner) / 2; const bw = (inner - gap * (gr.values.length - 1)) / gr.values.length;
      gr.values.forEach((v, vi) => {
        const x = x0 + vi * (bw + gap);
        if (v.value !== null && Number.isFinite(v.value)) {
          const y0 = sy(Math.max(yr.min, 0)), y1 = sy(Math.min(Math.max(v.value, yr.min), yr.max));
          const rect = el('rect', { x, y: Math.min(y0, y1), width: bw, height: Math.max(1, Math.abs(y0 - y1)), fill: v.color, rx: 1 }, g);
          rect.addEventListener('pointerenter', () => { const r = svg.getBoundingClientRect(); tip.innerHTML = `<div>${gr.label.replace(/\n/g, ' · ')}</div><div><i style="background:${v.color}"></i>${v.name}: ${fmt(v.value, 2)}${v.sd ? ` ± ${fmt(v.sd, 2)}` : ''}${v.ref !== undefined && v.ref !== null ? ` (paper ${fmt(v.ref, 2)})` : ''}</div>`; tip.style.left = `${((x + bw / 2) / W) * r.width}px`; tip.style.top = `${((Math.min(y0, y1)) / H) * r.height}px`; tip.classList.add('on'); });
          rect.addEventListener('pointerleave', () => tip.classList.remove('on'));
          if (v.sd) { const ya = sy(Math.min(yr.max, v.value + v.sd)), yb = sy(Math.max(yr.min, v.value - v.sd)); el('line', { x1: x + bw / 2, x2: x + bw / 2, y1: ya, y2: yb, stroke: 'var(--ink-2)', 'stroke-width': 1 }, g); }
        } else {
          el('text', { x: x + bw / 2, y: sy(yr.min) - 4, 'text-anchor': 'middle', 'font-size': 9 }, g).textContent = '∞';
        }
        if (v.ref !== undefined && v.ref !== null) el('line', { x1: x - 1, x2: x + bw + 1, y1: sy(Math.max(yr.min, Math.min(yr.max, v.ref))), y2: sy(Math.max(yr.min, Math.min(yr.max, v.ref))), stroke: 'var(--ink)', 'stroke-width': 2 }, g);
      });
      gr.label.split('\n').forEach((line, li) => { el('text', { x: m.l + gi * gw + gw / 2, y: H - m.b + 14 + 11 * li, 'text-anchor': 'middle', 'font-size': 10 }, g).textContent = line; });
    });
    if (yr.min < 0) el('line', { x1: m.l, x2: W - m.r, y1: sy(0), y2: sy(0), stroke: 'var(--rule-2)' }, g);
    for (const r of opts.refs || []) { const y = sy(r.value); el('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, stroke: r.color || 'var(--muted)', 'stroke-dasharray': '4 3' }, g); if (r.label) el('text', { x: W - m.r - 2, y: y - 4, 'text-anchor': 'end', class: 'ref-label', fill: r.color || 'var(--muted)' }, g).textContent = r.label; }
    const det = document.createElement('details'); det.className = 'data';
    det.innerHTML = `<summary>Numbers</summary><div class="table-scroll"><table><thead><tr><th></th>${names.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${opts.groups.map((gr) => `<tr><td>${gr.label.replace(/\n/g, ' ')}</td>${names.map((n) => { const v = gr.values.find((q) => q.name === n); return `<td>${v ? fmt(v.value, 3) + (v.ref !== undefined && v.ref !== null ? ` (paper ${fmt(v.ref, 3)})` : '') : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
    container.appendChild(det);
  };
  render();
  if (!container._ro) { let w = container.clientWidth; container._ro = new ResizeObserver(() => { if (Math.abs(container.clientWidth - w) > 8) { w = container.clientWidth; container._render(); } }); container._ro.observe(container); }
  container._render = render;
  return { update(o) { Object.assign(opts, o); render(); } };
}
