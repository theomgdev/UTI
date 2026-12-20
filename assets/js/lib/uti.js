// The UTI reference model, ported from uti/core.py to plain JavaScript.
// Units are bipolar (+1 / -1). Everything here is deterministic given a seed.
// Seeds differ from NumPy's, so browser runs land near the paper's numbers,
// not on them.

// ---------------------------------------------------------------- randomness
export function makeRng(seed) {
  let a = (seed >>> 0) ^ 0x9e3779b9;
  let spare = null;
  const random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let u = 0, v = 0;
    while (u === 0) u = random();
    v = random();
    const r = Math.sqrt(-2 * Math.log(u));
    spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  };
  const int = (k) => Math.floor(random() * k);
  const pm = () => (random() < 0.5 ? -1 : 1);
  return { random, normal, int, pm };
}

// p random bipolar patterns of length n, as one flat Float64Array (row = pattern)
export function patterns(p, n, rng) {
  const a = new Float64Array(p * n);
  for (let i = 0; i < a.length; i++) a[i] = rng.pm();
  return a;
}

export function row(m, k, n) { return m.subarray(k * n, (k + 1) * n); }

export function dot(a, b, n = a.length) {
  let s = 0;
  for (let i = 0; i < n; i++) s += a[i] * b[i];
  return s;
}

export function overlap(a, b) { return dot(a, b) / a.length; }

export function mean(a) { let s = 0; for (const v of a) s += v; return s / a.length; }
export function std(a) {
  const m = mean(a); let s = 0;
  for (const v of a) s += (v - m) * (v - m);
  return Math.sqrt(s / a.length);
}
export function median(a) {
  const b = [...a].sort((x, y) => x - y); const k = b.length >> 1;
  return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2;
}

// sign with ties to +1, so every state stays bipolar
export function signInto(h, out = h) {
  for (let i = 0; i < h.length; i++) out[i] = h[i] >= 0 ? 1 : -1;
  return out;
}

export function corrupt(x, noise, rng) {
  const y = Float64Array.from(x);
  for (let i = 0; i < y.length; i++) if (rng.random() < noise) y[i] = -y[i];
  return y;
}

export function geomGrid(lo, hi, k) {
  const out = new Set();
  for (let i = 0; i < k; i++) out.add(Math.round(lo * Math.pow(hi / lo, i / (k - 1))));
  return [...out].sort((a, b) => a - b);
}

// ------------------------------------------------------------ the two rules
// Kernel rule of the 2025 paper, for bipolar units: +eta/eps on agreement,
// -eta/2 on disagreement. Exactly A x_j x_i + D with:
export function driftOfKernel(eta, eps) {
  return { A: (eta * (1 / eps + 0.5)) / 2, D: (eta * (1 / eps - 0.5)) / 2 };
}

// ------------------------------------------------- a low-rank loop network
// W = A * sum_mu next_mu seq_mu^T + drift * 1 1^T, diagonal set to zero.
// The field W x is computed in O(P N) instead of O(N^2). Exact, not an approximation.
export class LoopNet {
  constructor(seq, p, n, { A = 1, drift = 0, next = null } = {}) {
    this.seq = seq; this.p = p; this.n = n; this.A = A; this.drift = drift;
    if (!next) {
      next = new Float64Array(p * n);
      for (let k = 0; k < p; k++) next.set(row(seq, (k + 1) % p, n), k * n);
    }
    this.next = next;
    this.c = new Float64Array(n); // diagonal of the Hebbian part
    for (let k = 0; k < p; k++)
      for (let j = 0; j < n; j++) this.c[j] += next[k * n + j] * seq[k * n + j];
    this.proj = new Float64Array(p);
    this.h = new Float64Array(n);
  }
  field(x) {
    const { p, n, seq, next, proj, h, A, drift, c } = this;
    let S = 0;
    for (let i = 0; i < n; i++) S += x[i];
    for (let k = 0; k < p; k++) {
      let s = 0; const o = k * n;
      for (let i = 0; i < n; i++) s += seq[o + i] * x[i];
      proj[k] = s;
    }
    h.fill(0);
    for (let k = 0; k < p; k++) {
      const pk = proj[k]; const o = k * n;
      for (let j = 0; j < n; j++) h[j] += next[o + j] * pk;
    }
    for (let j = 0; j < n; j++) h[j] = A * (h[j] - c[j] * x[j]) + drift * (S - x[j]);
    return h;
  }
  step(x, out = new Float64Array(this.n)) { return signInto(this.field(x), out); }
}

// --------------------------------------------------------- dense helpers
export function matvec(W, x, n, out) {
  for (let j = 0; j < n; j++) {
    let s = 0; const o = j * n;
    for (let i = 0; i < n; i++) s += W[o + i] * x[i];
    out[j] = s;
  }
  return out;
}

export function addOuter(W, a, b, n, scale) {
  for (let j = 0; j < n; j++) {
    const aj = a[j] * scale; if (aj === 0) continue; const o = j * n;
    for (let i = 0; i < n; i++) W[o + i] += aj * b[i];
  }
}

export function zeroDiag(W, n) { for (let j = 0; j < n; j++) W[j * n + j] = 0; }

// harmonic number H(n), exact for small n, asymptotic for large
export function harmonic(n) {
  if (n <= 0) return 0;
  if (n < 10) { let s = 0; for (let k = 1; k <= Math.floor(n); k++) s += 1 / k; return s; }
  const g = 0.5772156649015329;
  return Math.log(n) + g + 1 / (2 * n) - 1 / (12 * n * n);
}
