"""E6. Growing the network: is it really zero-loss?

Claim tested (UTI 2025, Sec. 6.3): new neurons can be added with random
weights; existing neurons fold them in through normal learning, and the
network keeps everything it knew ("zero-loss scaling").

Setup. Start with N0 = 200 units holding P0 = 20 memories (load 0.10, safely
under the 0.138 limit). Then learn P1 = 20 new memories. Options:
  no_growth       learn them in the same 200 units (load 0.20, over the limit)
  grow_zero       add 200 units whose new weights start at zero, then learn
  grow_random     add 200 units with random weights of size sigma (relative to
                  the typical existing weight), then learn
Old memories live on the old 200 units only; they are cued there and the new
units start from random states. We measure old and new recall.
"""
from __future__ import annotations

import numpy as np

from common import PALETTE, plt, save_fig, save_json
from uti import random_patterns, sign

N0, N1 = 200, 200
P0, P1 = 20, 20
SEEDS = 8
SIGMAS = [0.0, 0.5, 1.0, 2.0, 4.0]


def recall(w, pats, n_known, rng, noise=0.1, steps=30):
    """pats are defined on the first n_known units; other units start random."""
    n = w.shape[0]
    ok = []
    for x in pats:
        y = rng.choice([-1.0, 1.0], size=n)
        cue = x[:n_known].copy()
        cue[rng.random(n_known) < noise] *= -1
        y[:n_known] = cue
        for _ in range(steps):
            y = sign(w @ y)
        ok.append(abs(y[:n_known] @ x[:n_known]) / n_known)
    return float(np.mean(ok))


def run(mode, sigma, seed, rehearse=False):
    rng = np.random.default_rng(seed)
    old = random_patterns(P0, N0, rng)
    w = old.T @ old / N0
    np.fill_diagonal(w, 0.0)
    typical = np.std(w[~np.eye(N0, dtype=bool)])
    if mode == "no_growth":
        new = random_patterns(P1, N0, rng)
        w = w + new.T @ new / N0
        np.fill_diagonal(w, 0.0)
        return recall(w, old, N0, rng), recall(w, new, N0, rng)
    n = N0 + N1
    big = np.zeros((n, n))
    big[:N0, :N0] = w
    if sigma > 0:
        r = rng.normal(0, sigma * typical, (n, n))
        r[:N0, :N0] = 0.0
        big += r
    if rehearse:
        # self-rehearsal: each old memory is replayed on the old units while the
        # newcomers do whatever they happen to do (here: their own random
        # activity, since their weights are still zero), and the network learns
        # the joint state. Old memories thereby get a footprint on new units.
        ext = np.concatenate([old, rng.choice([-1.0, 1.0], size=(P0, N1))], axis=1)
        big[:N0, :N0] = 0.0
        big += ext.T @ ext / n
    new = random_patterns(P1, n, rng)
    big += new.T @ new / n
    np.fill_diagonal(big, 0.0)
    return recall(big, old, N0, rng), recall(big, new, n, rng)


def main():
    rows = []
    res = [run("no_growth", 0, s) for s in range(SEEDS)]
    rows.append(dict(mode="no_growth", sigma=None, old=float(np.mean([a for a, _ in res])),
                     old_sd=float(np.std([a for a, _ in res])), new=float(np.mean([b for _, b in res]))))
    # baseline before anything new is learned
    pre = []
    for s in range(SEEDS):
        rng = np.random.default_rng(s)
        old = random_patterns(P0, N0, rng)
        w = old.T @ old / N0; np.fill_diagonal(w, 0.0)
        pre.append(recall(w, old, N0, rng))
    rows.append(dict(mode="before", sigma=None, old=float(np.mean(pre)), old_sd=float(np.std(pre)), new=None))
    for sg in SIGMAS:
        res = [run("grow", sg, s) for s in range(SEEDS)]
        rows.append(dict(mode="grow", sigma=sg, old=float(np.mean([a for a, _ in res])),
                         old_sd=float(np.std([a for a, _ in res])), new=float(np.mean([b for _, b in res])),
                         new_sd=float(np.std([b for _, b in res]))))
    res = [run("grow", 0.0, s, rehearse=True) for s in range(SEEDS)]
    rows.append(dict(mode="grow_rehearse", sigma=0.0, old=float(np.mean([a for a, _ in res])),
                     old_sd=float(np.std([a for a, _ in res])), new=float(np.mean([b for _, b in res])),
                     new_sd=float(np.std([b for _, b in res]))))
    for r in rows:
        print(r)
    save_json("e6_growth.json", rows)

    fig, ax = plt.subplots(figsize=(5.5, 3.5))
    g = [r for r in rows if r["mode"] == "grow"]
    ax.errorbar([r["sigma"] for r in g], [r["old"] for r in g], yerr=[r["old_sd"] for r in g], fmt="o-",
                color=PALETTE[0], capsize=3, label="old memories after growth + new learning")
    ax.errorbar([r["sigma"] for r in g], [r["new"] for r in g], yerr=[r["new_sd"] for r in g], fmt="s-",
                color=PALETTE[2], capsize=3, label="new memories")
    ng = [r for r in rows if r["mode"] == "no_growth"][0]
    ax.axhline(ng["old"], color=PALETTE[3], ls="--", lw=1, label="old memories, no growth")
    rh = [r for r in rows if r["mode"] == "grow_rehearse"][0]
    ax.errorbar([0.0], [rh["old"]], yerr=[rh["old_sd"]], fmt="*", ms=10, color=PALETTE[4],
                label="old memories, growth + self-rehearsal")
    ax.set_xlabel("size of random weights given to new units (x typical weight)")
    ax.set_ylabel("recall overlap")
    ax.set_ylim(0, 1.05)
    ax.set_title("Growth saves memories only if newcomers start quiet")
    ax.legend(fontsize=7)
    save_fig(fig, "e6_growth.png")


if __name__ == "__main__":
    main()
