"""E1. The paper's rule, taken literally, is Hebb plus a constant drift.

Claim tested (UTI 2025, Sec. 1.1): weight_change = +-(lr / max(|output_diff|, eps))
makes correlated neurons synchronise and so stores patterns.

Prediction (derived in the paper, Sec. 3): for bipolar units the rule equals
A * x_j x_i + D with D > 0 whenever eps < 2. The drift adds D to every weight
on every step, so after storing a loop of length P the drift field on a unit is
about D * P * sqrt(N), while the useful signal is about A * N. The loop should
break once P grows like sqrt(N), not like N, and the network should fall into a
"consensus" state where almost every unit has the same sign.

We store loops of P random patterns (teacher-forced, one pass), then cue with a
10%-corrupted first pattern and measure how well the loop is replayed.
"""
from __future__ import annotations

import numpy as np

from common import PALETTE, plt, save_fig, save_json
from uti import TemporalNet, drift_of_kernel, random_patterns

NS = [100, 200, 400, 800]
EPS = [0.01, 0.1, 0.5, 1.0, 2.0]  # eps = 2 removes the drift exactly
SEEDS = 5
THRESH = 0.9


def build(seq, rule, eps):
    """Closed form of store_cycle (tested equal in tests/test_core.py)."""
    p, n = seq.shape
    nxt = np.roll(seq, -1, axis=0)
    hebb = nxt.T @ seq
    if rule == "hebb":
        w = hebb
    else:
        a, d = drift_of_kernel(1.0, eps)
        w = a * hebb + d * p * np.ones((n, n))
    np.fill_diagonal(w, 0.0)
    return w


def p_grid(n):
    g = sorted(set(np.unique(np.round(np.geomspace(2, 0.45 * n, 18)).astype(int)).tolist()))
    return g


def main():
    out = {"thresh": THRESH, "runs": []}
    for n in NS:
        for rule, eps in [("hebb", None)] + [("kernel", e) for e in EPS]:
            for p in p_grid(n):
                ms, cons = [], []
                for s in range(SEEDS):
                    rng = np.random.default_rng(1000 * n + 17 * p + s)
                    seq = random_patterns(p, n, rng)
                    net = TemporalNet(n, rng)
                    net.W = build(seq, rule, eps)
                    ms.append(net.recall_cycle(seq, noise=0.1))
                    x = seq[0].copy()
                    x[rng.random(n) < 0.1] *= -1
                    final = net.run(x, 2 * p + 5)[-1]
                    cons.append(abs(final.mean()))
                out["runs"].append(dict(n=n, rule=rule, eps=eps, p=p,
                                        recall=float(np.mean(ms)), recall_sd=float(np.std(ms)),
                                        consensus=float(np.mean(cons))))
        print("done N", n, flush=True)

    # capacity: largest P whose mean recall >= THRESH (all smaller P also pass)
    caps = {}
    for n in NS:
        for rule, eps in [("hebb", None)] + [("kernel", e) for e in EPS]:
            rows = [r for r in out["runs"] if r["n"] == n and r["rule"] == rule and r["eps"] == eps]
            rows.sort(key=lambda r: r["p"])
            cap = 0
            for r in rows:
                if r["recall"] >= THRESH:
                    cap = r["p"]
                else:
                    break
            key = "hebb" if rule == "hebb" else f"kernel_eps={eps}"
            caps.setdefault(key, {})[n] = cap
    out["capacity"] = caps

    # power-law fits P_c ~ N^b
    fits = {}
    for key, d in caps.items():
        ns = np.array(sorted(d))
        cs = np.array([d[k] for k in ns], float)
        if np.all(cs > 0):
            b, loga = np.polyfit(np.log(ns), np.log(cs), 1)
            fits[key] = {"exponent": float(b), "prefactor": float(np.exp(loga))}
    out["fits"] = fits
    save_json("e1_kernel_drift.json", out)

    # ---- figure: capacity vs N
    fig, axes = plt.subplots(1, 2, figsize=(9.5, 3.6))
    ax = axes[0]
    keys = ["hebb", "kernel_eps=2.0", "kernel_eps=1.0", "kernel_eps=0.5", "kernel_eps=0.1", "kernel_eps=0.01"]
    labels = ["centred Hebb", "kernel, eps=2 (no drift)", "kernel, eps=1", "kernel, eps=0.5",
              "kernel, eps=0.1", "kernel, eps=0.01"]
    for k, lab, c in zip(keys, labels, PALETTE):
        d = caps[k]
        ax.plot(NS, [d[n] for n in NS], "o-", color=c, label=lab,
                ls="--" if k == "kernel_eps=2.0" else "-")
    ax.plot(NS, [np.sqrt(n) for n in NS], ":", color="k", lw=1, label=r"$\sqrt{N}$")
    ax.set_xscale("log"); ax.set_yscale("log")
    ax.set_xlabel("network size N"); ax.set_ylabel("loop capacity P (recall >= 0.9)")
    ax.set_title("Loop capacity: linear vs square-root")
    ax.legend(fontsize=7)

    ax = axes[1]
    n = 400
    for (rule, eps), c, lab in zip([("hebb", None), ("kernel", 0.01)], PALETTE, ["centred Hebb", "kernel, eps=0.01"]):
        rows = sorted([r for r in out["runs"] if r["n"] == n and r["rule"] == rule and r["eps"] == eps],
                      key=lambda r: r["p"])
        ax.plot([r["p"] for r in rows], [r["recall"] for r in rows], "o-", color=c, label=lab + ": recall")
        ax.plot([r["p"] for r in rows], [r["consensus"] for r in rows], "s:", color=c, label=lab + ": consensus |<x>|")
    ax.set_xscale("log")
    ax.set_xlabel("loop length P (N = 400)")
    ax.set_title("Recall collapses into consensus")
    ax.legend(fontsize=7)
    save_fig(fig, "e1_kernel_drift.png")
    print(json.dumps(caps, indent=1)); print(json.dumps(fits, indent=1))


if __name__ == "__main__":
    import json
    main()
