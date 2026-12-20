// Page-level helpers shared by the labs: worker jobs, controls, readouts.
let worker = null, seq = 0; const pending = new Map();
function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('../worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    const job = pending.get(data.id); if (!job) return;
    if ('progress' in data) { job.onProgress?.(data.progress); return; }
    pending.delete(data.id);
    if (data.error) job.reject(new Error(data.error)); else job.resolve(data.result);
  };
  worker.onerror = (e) => { for (const j of pending.values()) j.reject(new Error(e.message || 'worker failed')); pending.clear(); worker = null; };
  return worker;
}
export function job(exp, fn, args, onProgress) {
  return new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject, onProgress }); getWorker().postMessage({ id, exp, fn, args }); });
}

// wire a button to a worker job with a progress bar and a status line
export function runner(btn, { status, bar, label = btn.textContent, busy = 'Running…' }, fn) {
  btn.addEventListener('click', async () => {
    if (btn.disabled) return;
    btn.disabled = true; btn.textContent = busy; const t0 = performance.now();
    if (bar) bar.style.width = '0%';
    try {
      await fn((p) => { if (bar) bar.style.width = `${Math.round(p * 100)}%`; });
      if (status) status.textContent = `Done in ${((performance.now() - t0) / 1000).toFixed(1)} s on this device.`;
    } catch (e) { if (status) status.textContent = `Something went wrong: ${e.message}`; console.error(e); }
    finally { btn.disabled = false; btn.textContent = label; if (bar) setTimeout(() => (bar.style.width = '0%'), 600); }
  });
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// range input + <output>; returns getter
export function range(id, fmt = (v) => v, onInput) {
  const inp = document.getElementById(id); const out = document.querySelector(`output[for="${id}"]`);
  const val = () => +inp.value;
  const show = () => { if (out) out.textContent = fmt(val()); };
  inp.addEventListener('input', () => { show(); onInput?.(val()); });
  show();
  return val;
}
// segmented control: <div class="seg" data-name=..><button data-v=..>
export function seg(name, onChange) {
  const root = document.querySelector(`.seg[data-name="${name}"]`); const btns = [...root.querySelectorAll('button')];
  let v = (btns.find((b) => b.getAttribute('aria-pressed') === 'true') || btns[0]).dataset.v;
  btns.forEach((b) => b.addEventListener('click', () => { btns.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); v = b.dataset.v; onChange?.(v); }));
  return () => v;
}
export function set(id, text) { const e = document.getElementById(id); if (e) e.textContent = text; }
export function pct(v, d = 0) { return v === null || v === undefined || Number.isNaN(v) ? '–' : `${(v * 100).toFixed(d)}%`; }
export async function data(name) { const r = await fetch(new URL(`../../data/${name}.json`, import.meta.url)); return r.json(); }
export function inView(el, fn) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '200px' }); io.observe(el); }
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
