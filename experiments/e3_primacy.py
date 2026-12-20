"""E3. The 7-70 rule: when do early experiences dominate?

Claim tested (UTI 2025, Sec. 2.3): "the initial 7% of learning determines 70%
of final behaviour".

Setup. N = 300 units, fixed-point memories (loops of length one). A stream of
T = 1000 presentations: the first 7% show 4 "early" patterns, the other 93%
show 4 different "late" patterns. "Behaviour" is the basin share: the fraction
of random starting states that end in an early memory, among those that end
in any stored memory.

Regimes:
  const      constant learning rate, no forgetting
  decay      constant rate with weight decay (a palimpsest)
  inv_t      learning rate eta_t = 1 / t, the paper's "data-inverse" rate
  self       continuous inference learning: after the early phase the input is
             only a nudge of strength beta; the network settles and learns
             from its own settled state (what it "thought"), not from the input.

Analytic note for inv_t: with eta_t = 1/t the first fraction f of T updates
carries H(fT) / H(T) of the total weight, where H is the harmonic number
(H(n) ~ ln n + 0.577). For f = 0.07 this is 0.646 at T = 1000 (the simulation
measures 0.646) and reaches 0.70 at T ~ 4,000. It keeps creeping towards 1.
"""
from __future__ import annotations

import numpy as np

from common import PALETTE, plt, save_fig, save_json
from uti import random_patterns, sign

N = 300
T = 1000
F_EARLY = 0.07
K = 4
SEEDS = 5
PROBES = 400


def basin_share(w, early, late, rng):
    allp = np.vstack([early, late])
    x = rng.choice([-1.0, 1.0], size=(PROBES, N))
    for _ in range(40):
        x = sign(x @ w.T)
    m = np.abs(x @ allp.T) / N  # |overlap|, memories are stored with both signs
    best = m.argmax(axis=1)
    ok = m.max(axis=1) > 0.8
    e = np.sum(ok & (best < K))
    l = np.sum(ok & (best >= K))
    return (e / max(e + l, 1)), float(ok.mean())


def run(regime, seed, beta=0.5):
    rng = np.random.default_rng(seed)
    early = random_patterns(K, N, rng)
    late = random_patterns(K, N, rng)
    w = np.zeros((N, N))
    t_early = int(F_EARLY * T)
    for t in range(1, T + 1):
        src = early if t <= t_early else late
        u = src[rng.integers(K)]
        eta = 1.0 / N
        if regime == "inv_t":
            eta = 1.0 / (t * N)
        if regime == "decay":
            w *= 1 - 0.004
        if regime == "self" and t > t_early:
            # the input only nudges; the network settles and learns its own state
            x = u.copy()
            x[rng.random(N) < 0.3] *= -1
            for _ in range(6):
                h = w @ x
                h = h / (np.std(h) + 1e-12)
                x = sign(h + beta * u)
            v = x
        else:
            v = u
        w += eta * np.outer(v, v)
        np.fill_diagonal(w, 0.0)
    share, conv = basin_share(w, early, late, np.random.default_rng(seed + 999))
    return share, conv, weight_fraction(w, early, late), recall(w, early, rng), recall(w, late, rng)


def weight_fraction(w, early, late):
    """Share of the stored 'strength' that belongs to early memories."""
    se = np.mean([x @ w @ x for x in early])
    sl = np.mean([x @ w @ x for x in late])
    return float(se / (se + sl))


def recall(w, pats, rng, noise=0.1):
    ok = []
    for x in pats:
        y = x.copy()
        y[rng.random(N) < noise] *= -1
        for _ in range(30):
            y = sign(w @ y)
        ok.append(abs(y @ x) / N > 0.95)
    return float(np.mean(ok))


def sweep(seed):
    """Basin share as a function of the early weight fraction, built directly."""
    rng = np.random.default_rng(seed)
    early = random_patterns(K, N, rng)
    late = random_patterns(K, N, rng)
    ce = early.T @ early
    cl = late.T @ late
    rows = []
    for fe in np.linspace(0.05, 0.95, 19):
        w = fe * ce + (1 - fe) * cl
        np.fill_diagonal(w, 0.0)
        share, _ = basin_share(w, early, late, np.random.default_rng(seed + 5))
        rows.append((float(fe), share, recall(w, early, rng), recall(w, late, rng)))
    return rows


def summarise(res):
    keys = ["share", "converged", "weight_fraction", "early_recall", "late_recall"]
    arr = np.array(res, float)
    d = {k: float(arr[:, i].mean()) for i, k in enumerate(keys)}
    d["share_sd"] = float(arr[:, 0].std())
    return d


def main():
    out = {"T": T, "f_early": F_EARLY, "rows": []}
    for regime in ["const", "decay", "inv_t"]:
        d = summarise([run(regime, s) for s in range(SEEDS)])
        d.update(regime=regime, beta=None)
        out["rows"].append(d); print(d, flush=True)
    for beta in [0.0, 0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0]:
        d = summarise([run("self", s, beta) for s in range(SEEDS)])
        d.update(regime="self", beta=beta)
        out["rows"].append(d); print(d, flush=True)

    sw = np.array([sweep(100 + s) for s in range(SEEDS)])  # seeds x 19 x 4
    out["sweep"] = [dict(early_weight_fraction=float(sw[0, i, 0]), share=float(sw[:, i, 1].mean()),
                         share_sd=float(sw[:, i, 1].std()), early_recall=float(sw[:, i, 2].mean()),
                         late_recall=float(sw[:, i, 3].mean())) for i in range(sw.shape[1])]

    from scipy.optimize import brentq
    from scipy.special import digamma

    def harmonic(n):
        return digamma(n + 1) + np.euler_gamma

    def share_at(t):
        return harmonic(np.floor(F_EARLY * t)) / harmonic(t)

    ts = np.logspace(2, 6, 60)
    out["inv_t_weight_share"] = [{"T": float(t), "share": float(share_at(t))} for t in ts]
    t70 = float(np.exp(brentq(lambda lt: share_at(np.exp(lt)) - 0.7, 5, 12)))
    out["inv_t_T_for_70"] = t70
    save_json("e3_primacy.json", out)

    fig, axes = plt.subplots(1, 3, figsize=(13, 3.6))
    ax = axes[0]
    sv = out["sweep"]
    ax.plot([r["early_weight_fraction"] for r in sv], [r["share"] for r in sv], "o-", color=PALETTE[0],
            label="basin share of early memories")
    ax.plot([r["early_weight_fraction"] for r in sv], [r["early_recall"] for r in sv], "s:", color=PALETTE[2],
            label="early memories still recallable")
    ax.plot([0, 1], [0, 1], color="gray", lw=0.8, ls="--", label="proportional")
    names = {"const": "constant", "decay": "decay", "inv_t": "1/t"}
    for r, c in zip([x for x in out["rows"] if x["regime"] != "self"], PALETTE[3:]):
        ax.axvline(r["weight_fraction"], color=c, lw=1, ls=":")
        ax.text(r["weight_fraction"] + 0.01, 0.5, names[r["regime"]], rotation=90, fontsize=7, color=c)
    ax.set_xlabel("fraction of stored strength held by early memories")
    ax.set_ylabel("fraction")
    ax.set_title("Behaviour amplifies whoever is stronger")
    ax.legend(fontsize=7, loc="lower right")

    ax = axes[1]
    tt = [r["T"] for r in out["inv_t_weight_share"]]
    ax.semilogx(tt, [r["share"] for r in out["inv_t_weight_share"]], color=PALETTE[4])
    ax.axhline(0.70, color="k", ls="--", lw=1); ax.axvline(t70, color="k", ls=":", lw=1)
    ax.set_xlabel("total number of updates T")
    ax.set_ylabel("weight held by the first 7%")
    ax.set_title(f"With eta = 1/t, '7-70' happens at T ~ {t70:,.0f}")

    ax = axes[2]
    sr = [r for r in out["rows"] if r["regime"] == "self"]
    ax.errorbar([r["beta"] for r in sr], [r["share"] for r in sr], yerr=[r["share_sd"] for r in sr],
                fmt="o-", color=PALETTE[1], capsize=3, label="basin share of early memories")
    ax.plot([r["beta"] for r in sr], [r["late_recall"] for r in sr], "s:", color=PALETTE[2],
            label="late memories learned")
    ax.set_xlabel("input strength beta (how hard the world can push)")
    ax.set_ylim(-0.05, 1.05)
    ax.set_title("Learning from its own thoughts locks habits in")
    ax.legend(fontsize=7)
    save_fig(fig, "e3_primacy.png")


if __name__ == "__main__":
    main()
