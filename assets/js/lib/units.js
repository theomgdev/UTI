// Drawing units: one square per unit, ink when +1, paper when -1.
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export function colors() { return { on: css('--unit-on'), off: css('--unit-off'), s1: css('--s1'), s2: css('--s2'), s3: css('--s3'), muted: css('--muted'), rule: css('--rule') }; }

// draw a state vector as a cols x rows grid; mark: optional Uint8Array of units to tint
export function drawGrid(canvas, x, cols, { gap = 1, cell = null, tint = null, tintColor = null } = {}) {
  const rows = Math.ceil(x.length / cols);
  const c = colors();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = canvas.clientWidth || cols * (cell || 10);
  const size = cell || Math.max(2, (cssW - gap * (cols - 1)) / cols);
  const w = Math.round((size * cols + gap * (cols - 1)) * dpr), h = Math.round((size * rows + gap * (rows - 1)) * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = css('--card') || c.off; ctx.fillRect(0, 0, w, h);
  const s = size * dpr, g = gap * dpr;
  for (let i = 0; i < x.length; i++) {
    const r = Math.floor(i / cols), q = i % cols;
    ctx.fillStyle = x[i] > 0 ? (tint && tint[i] ? tintColor || c.s2 : c.on) : c.off;
    ctx.fillRect(q * (s + g), r * (s + g), s, s);
  }
}

// raster: time runs down, a subset of units across. rows: array of Float64Array
export function drawRaster(canvas, rows, { units = 100, cellW = null, cellH = 4, highlight = null } = {}) {
  const n = rows[0].length; const idx = [];
  for (let k = 0; k < Math.min(units, n); k++) idx.push(Math.floor((k * n) / Math.min(units, n)));
  const c = colors(); const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = canvas.clientWidth || 300; const cw = cellW || cssW / idx.length;
  const w = Math.round(cw * idx.length * dpr), h = Math.round(cellH * rows.length * dpr);
  canvas.width = w; canvas.height = h; canvas.style.height = `${cellH * rows.length}px`;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = c.off; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = c.on;
  const sw = cw * dpr, sh = cellH * dpr;
  rows.forEach((x, t) => idx.forEach((i, k) => { if (x[i] > 0) ctx.fillRect(Math.floor(k * sw), Math.floor(t * sh), Math.ceil(sw), Math.ceil(sh)); }));
  if (highlight) { ctx.fillStyle = highlight.color; ctx.globalAlpha = 0.18; ctx.fillRect(0, highlight.from * sh, w, (highlight.to - highlight.from) * sh); ctx.globalAlpha = 1; }
}

export function onTheme(fn) { window.addEventListener('uti:theme', fn); const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener?.('change', fn); }
