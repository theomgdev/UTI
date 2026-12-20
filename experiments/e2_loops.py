"""E2. Loops as short-term memory: capacity and "thinking time".

Claims tested (UTI 2025, Sec. 2.1 and 3.3): groups of neurons that keep firing
together form loops that hold information across time steps; the network
"thinks until it reaches a conclusion", and convergence time can vary.

Part A validates our implementation against the known theory of sequence
storage with the asymmetric (temporal) Hebb rule: replay from a perfect start
breaks down near alpha = P/N ~ 0.27 (During, Coolen and Sherrington, 1998).

Part B measures how long the network needs to settle onto a stored memory as
the cue gets more ambiguous. Settling time is the network's "deliberation".
"""
from __future__ import annotations

import numpy as np

from common import PALETTE, plt, save_fig, save_json
from uti import TemporalNet, random_patterns, sign

SEEDS = 6


def loop_w(seq):
    nxt = np.roll(seq, -1, axis=0)
    w = nxt.T @ seq / seq.shape[1]
    np.fill_diagonal(w, 0.0)
    return w


def part_a():
    rows = []
    for n in [500, 1000, 2000]:
        for alpha in np.round(np.arange(0.10, 0.42, 0.02), 3):
            p = int(round(alpha * n))
            finals = []
            for s in range(SEEDS):
                rng = np.random.default_rng(10_000 + n + 37 * p + s)
                seq = random_patterns(p, n, rng)
                net = TemporalNet(n, rng)
                net.W = loop_w(seq)
                steps = 60
                traj = net.run(seq[0], steps)
                finals.append(float(traj[-1] @ seq[steps % p] / n))
            rows.append(dict(n=n, alpha=float(alpha), m_final=float(np.mean(finals)),
                             m_sd=float(np.std(finals))))
        print("A done", n, flush=True)
    return rows


def part_b():
    """Point attractors (loops of length one) with symmetric Hebb, N = 1000."""
    n = 1000
    rows = []
    for alpha in [0.02, 0.05, 0.08, 0.11]:
        p = int(alpha * n)
        for noise in [0.05, 0.15, 0.25, 0.35, 0.42]:
            times, success = [], []
            for s in range(SEEDS):
                rng = np.random.default_rng(77 + s + int(1000 * alpha))
                pats = random_patterns(p, n, rng)
                w = pats.T @ pats / n
                np.fill_diagonal(w, 0.0)
                for trial in range(10):
                    k = rng.integers(p)
                    x = pats[k].copy()
                    x[rng.random(n) < noise] *= -1
                    t_settle = None
                    for t in range(1, 60):
                        x_new = sign(w @ x)
                        if np.array_equal(x_new, x):
                            t_settle = t - 1
                            break
                        x = x_new
                    if t_settle is None:
                        t_settle = 60
                    times.append(t_settle)
                    success.append(float(x @ pats[k] / n) > 0.95)
            rows.append(dict(alpha=alpha, noise=noise, t_mean=float(np.mean(times)),
                             t_sd=float(np.std(times)), success=float(np.mean(success))))
    return rows


def main():
    a = part_a()
    b = part_b()
    save_json("e2_loops.json", {"part_a": a, "part_b": b})

    fig, axes = plt.subplots(1, 2, figsize=(9.5, 3.5))
    ax = axes[0]
    for n, c in zip([500, 1000, 2000], PALETTE):
        r = [x for x in a if x["n"] == n]
        ax.errorbar([x["alpha"] for x in r], [x["m_final"] for x in r], yerr=[x["m_sd"] for x in r],
                    fmt="o-", ms=3, color=c, label=f"N = {n}", capsize=2)
    ax.axvline(0.269, color="k", ls=":", lw=1, label="theory, alpha_c ~ 0.27")
    ax.axvline(0.138, color="gray", ls="--", lw=1, label="Hopfield fixed points, 0.138")
    ax.set_xlabel("load alpha = P / N"); ax.set_ylabel("overlap after 60 steps")
    ax.set_title("A loop of P patterns replays itself")
    ax.legend(fontsize=7)

    ax = axes[1]
    for alpha, c in zip([0.02, 0.05, 0.08, 0.11], PALETTE):
        r = [x for x in b if x["alpha"] == alpha]
        ax.plot([x["noise"] for x in r], [x["t_mean"] for x in r], "o-", color=c, label=f"load {alpha}")
    ax.set_xlabel("cue corruption (fraction of flipped bits)")
    ax.set_ylabel("steps until the state stops changing")
    ax.set_title("Ambiguous cues take longer to settle")
    ax.legend(fontsize=7)
    save_fig(fig, "e2_loops.png")
    for x in b:
        print(x)


if __name__ == "__main__":
    main()
