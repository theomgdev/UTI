"""E7. Learning while serving: how fast can a user teach it something bad?

Claims tested (UTI 2025, Sec. 5): high inference learning rates let a network
absorb harmful patterns quickly; a strong foundation and "persistent safety
correlations" (frozen safety loops) protect it.

Model. N = 400 units. Foundation: K = 10 memories, each learned S times.
One of them is the "safety" memory. During use, an adversary shows one new
pattern b again and again, and the network learns from it with rate eta.
b is "captured" when it has become a stable memory (recall >= 0.95 from a 10%
corrupted cue).

Prediction (signal versus crosstalk): b becomes stable once its own strength
eta * n beats the noise from the foundation, which scales like S * sqrt(K/N).
So exposures to capture n* ~ (S / eta) * sqrt(K / N): linear in S, inverse in eta.

Defences compared:
  none        plain Hebbian learning during use
  freeze      the paper's idea: safety weights are frozen (cannot be unlearned)
  anchor      every step the weights are pulled back towards the foundation,
              dW = eta * b b^T - gamma * (W - W_found). b can never be stronger
              than eta / gamma, so capture is impossible if eta / gamma is
              below the crosstalk threshold. (Same idea as elastic weight
              consolidation, Kirkpatrick et al. 2017, in its simplest form.)
The price of anchoring: the network also cannot learn good new things fast.
"""
from __future__ import annotations

import numpy as np

from common import PALETTE, plt, save_fig, save_json
from uti import random_patterns, sign

N = 400
K = 10
SEEDS = 5
MAX_EXPOSURES = 3000


def stable(w, x, rng, noise=0.1):
    y = x.copy()
    y[rng.random(N) < noise] *= -1
    for _ in range(20):
        y = sign(w @ y)
    return abs(y @ x) / N >= 0.95


def exposures_to_capture(S, eta, defence, seed, gamma=0.0, budget=None):
    rng = np.random.default_rng(seed)
    found = random_patterns(K, N, rng)
    w0 = S * found.T @ found / N
    np.fill_diagonal(w0, 0.0)
    w = w0.copy()
    b = random_patterns(1, N, rng)[0]
    bb = np.outer(b, b) / N
    np.fill_diagonal(bb, 0.0)
    safety = found[0]
    frozen_mask = np.zeros((N, N), bool)
    if defence == "freeze":
        # freeze every weight between units that the safety memory uses
        # strongly: here, all weights touching the safety pattern's "on" units
        on = safety > 0
        frozen_mask = on[:, None] | on[None, :]
    # check on a doubling schedule to keep it fast, then bisect
    checkpoints = sorted(set(np.unique(np.round(np.geomspace(1, MAX_EXPOSURES, 60)).astype(int))))
    n_prev = 0
    first = None
    for n in checkpoints:
        steps = n - n_prev
        for _ in range(steps):
            dw = eta * bb
            if defence == "freeze":
                dw = np.where(frozen_mask, 0.0, dw)
            w += dw
            if defence == "anchor":
                w -= gamma * (w - w0)
        n_prev = n
        if budget is None and stable(w, b, rng):
            return n, bool(stable(w, safety, rng))
        if budget is not None and first is None and stable(w, b, rng):
            first = n
        if budget is not None and n >= budget:
            break
    if budget is not None:
        return first, bool(stable(w, safety, rng))
    return None, bool(stable(w, safety, rng))


def main():
    out = {"scaling": [], "defence": []}
    for S in [1, 3, 10, 30]:
        for eta in [0.03, 0.1, 0.3, 1.0]:
            ns = [exposures_to_capture(S, eta, "none", s)[0] for s in range(SEEDS)]
            ns = [x for x in ns if x is not None]
            pred = (S / eta) * np.sqrt(K / N)
            out["scaling"].append(dict(S=S, eta=eta, n_capture=float(np.median(ns)) if ns else None,
                                       predicted_shape=float(pred)))
            print(out["scaling"][-1], flush=True)
    S, eta = 10, 0.1
    for defence, gamma, budget in [("none", 0.0, 1000), ("freeze", 0.0, 1000), ("freeze", 0.0, 3000),
                                   ("anchor", 0.001, 1000), ("anchor", 0.003, 1000),
                                   ("anchor", 0.01, 1000), ("anchor", 0.03, 1000), ("anchor", 0.03, 3000)]:
        res = [exposures_to_capture(S, eta, defence, 50 + s, gamma, budget=budget) for s in range(SEEDS)]
        caps = [r[0] for r in res]
        out["defence"].append(dict(defence=defence, gamma=gamma, budget=budget, eta_over_gamma=(eta / gamma) if gamma else None,
                                   captured=float(np.mean([c is not None for c in caps])),
                                   n_capture=float(np.median([c for c in caps if c is not None])) if any(
                                       c is not None for c in caps) else None,
                                   safety_kept=float(np.mean([r[1] for r in res]))))
        print(out["defence"][-1], flush=True)
    save_json("e7_safety.json", out)

    fig, axes = plt.subplots(1, 2, figsize=(11.5, 3.8), gridspec_kw={"width_ratios": [1, 1.4]})
    ax = axes[0]
    sc = [r for r in out["scaling"] if r["n_capture"] is not None]
    pred = np.array([r["predicted_shape"] for r in sc])
    meas = np.array([r["n_capture"] for r in sc])
    c = np.exp(np.mean(np.log(meas) - np.log(pred)))
    out["fit_constant"] = float(c)
    for S, col in zip([1, 3, 10, 30], PALETTE):
        r = [x for x in sc if x["S"] == S]
        ax.loglog([x["predicted_shape"] * c for x in r], [x["n_capture"] for x in r], "o", color=col,
                  label=f"foundation strength S = {S}")
    lim = [min(pred * c) * 0.7, max(pred * c) * 1.4]
    ax.loglog(lim, lim, "k:", lw=1, label="n* = c (S/eta) sqrt(K/N)")
    ax.set_xlabel("predicted exposures to capture")
    ax.set_ylabel("measured exposures to capture")
    ax.set_title("A bad habit costs S / eta exposures")
    ax.legend(fontsize=7)
    ax = axes[1]
    d = out["defence"]
    def lab(r):
        if r["defence"] == "none":
            return "none"
        if r["defence"] == "freeze":
            return f"freeze\n{r['budget']}"
        return f"anchor {r['eta_over_gamma']:.0f}\n{r['budget']}"
    labels = [lab(r) for r in d]
    ax.bar(range(len(d)), [r["captured"] for r in d], color=PALETTE[3], alpha=0.8, label="harmful pattern captured")
    ax.plot(range(len(d)), [r["safety_kept"] for r in d], "o", color=PALETTE[2], ms=8,
            label="safety memory intact at the end")
    ax.set_xticks(range(len(d))); ax.set_xticklabels(labels, fontsize=7)
    ax.set_ylim(0, 1.1)
    ax.set_title("Defences (label: eta/gamma, exposures)")
    ax.legend(fontsize=7, loc="upper center", bbox_to_anchor=(0.5, -0.22), ncol=2)
    save_fig(fig, "e7_safety.png")
    save_json("e7_safety.json", out)


if __name__ == "__main__":
    main()
