"""E4. Dream-state training: what it can learn, and what it is missing.

Claim tested (UTI 2025, Sec. 3.1): the network "experiences correct responses
as if self-generated" (input at t-1, desired output at t, both clamped) and
Hebbian correlation then builds input -> output mappings.

Observation. In a one-step mapping, clamped Hebb gives dW = y u^T. If we also
let the network answer by itself first (a free "wake" phase, y_hat = sign(W u))
and subtract that, we get the contrastive Hebbian update dW = (y - y_hat) u^T
(Movellan 1991), which for one step is exactly the perceptron rule. So the
dream phase is half of a known, much stronger algorithm. We measure both, on
unbiased random patterns and on correlated patterns (real data is correlated).

Task: P random associations u -> y, with N_in = 200 and N_out = 100.
Metric: fraction of output bits correct from a 10%-corrupted input.
"""
from __future__ import annotations

import numpy as np

from common import PALETTE, plt, save_fig, save_json
from uti import random_patterns, sign

N_IN, N_OUT = 200, 100
SEEDS = 5
EPOCHS = 100


def correlated(p, n, rng, c):
    """Patterns that share a common prototype with probability (1+c)/2 per bit."""
    proto = rng.choice([-1.0, 1.0], size=n)
    keep = rng.random((p, n)) < (1 + c) / 2
    rand = rng.choice([-1.0, 1.0], size=(p, n))
    return np.where(keep, proto, rand)


def make(p, rng, c):
    if c == 0:
        return random_patterns(p, N_IN, rng), random_patterns(p, N_OUT, rng)
    return correlated(p, N_IN, rng, c), correlated(p, N_OUT, rng, c)


def train_dream(u, y):
    return y.T @ u  # every pair once; more passes only rescale W


def train_contrastive(u, y, rng, kappa=0.0):
    """Dream (clamped) minus wake (free answer). With kappa > 0 the wake phase
    also counts an answer as wrong when it is right but only barely, which is
    the classic perceptron-with-margin (Krauth and Mezard, 1987 style)."""
    w = np.zeros((N_OUT, N_IN))
    for _ in range(EPOCHS):
        idx = rng.permutation(len(u))
        changed = 0
        for k in idx:
            h = w @ u[k]
            norm = np.linalg.norm(w, axis=1) + 1e-12
            bad = y[k] * h < kappa * norm
            if kappa == 0.0:
                bad = sign(h) != y[k]
            if np.any(bad):
                w[bad] += np.outer(y[k][bad], u[k])
                changed += 1
        if changed == 0:
            break
    return w


def score(w, u, y, rng, noise=0.1):
    un = u.copy()
    un[rng.random(un.shape) < noise] *= -1
    return float(np.mean(sign(un @ w.T) == y))


def main():
    rows = []
    for c in [0.0, 0.4]:
        for alpha in [0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1.0, 1.5]:
            p = int(alpha * N_IN)
            res = {k: [] for k in ["dream", "contrastive", "contrastive_margin"]}
            clean = {k: [] for k in res}
            for s in range(SEEDS):
                rng = np.random.default_rng(5000 + s + int(100 * alpha) + int(1000 * c))
                u, y = make(p, rng, c)
                ws = {"dream": train_dream(u, y), "contrastive": train_contrastive(u, y, rng),
                      "contrastive_margin": train_contrastive(u, y, rng, kappa=2.0)}
                for k, w in ws.items():
                    res[k].append(score(w, u, y, rng))
                    clean[k].append(score(w, u, y, rng, noise=0.0))
            row = dict(corr=c, alpha=alpha)
            for k in res:
                row[k] = float(np.mean(res[k])); row[k + "_sd"] = float(np.std(res[k]))
                row[k + "_clean"] = float(np.mean(clean[k]))
            rows.append(row)
            print(rows[-1], flush=True)
    save_json("e4_dream.json", {"rows": rows, "n_in": N_IN, "n_out": N_OUT})

    fig, axes = plt.subplots(1, 2, figsize=(9.5, 3.5), sharey=True)
    for ax, c, title in zip(axes, [0.0, 0.4], ["independent patterns", "correlated patterns (c = 0.4)"]):
        r = [x for x in rows if x["corr"] == c]
        a = [x["alpha"] for x in r]
        ax.errorbar(a, [x["dream"] for x in r], yerr=[x["dream_sd"] for x in r], fmt="o-",
                    color=PALETTE[1], capsize=2, label="dream only (clamped Hebb)")
        ax.errorbar(a, [x["contrastive"] for x in r], yerr=[x["contrastive_sd"] for x in r], fmt="s-",
                    color=PALETTE[0], capsize=2, label="dream minus wake")
        ax.errorbar(a, [x["contrastive_margin"] for x in r], yerr=[x["contrastive_margin_sd"] for x in r],
                    fmt="^-", color=PALETTE[2], capsize=2, label="dream minus wake, with margin")
        ax.plot(a, [x["dream_clean"] for x in r], ":", color=PALETTE[1], lw=1, label="dream only, clean cue")
        ax.plot(a, [x["contrastive_clean"] for x in r], ":", color=PALETTE[0], lw=1,
                label="dream minus wake, clean cue")
        ax.axhline(0.5, color="gray", ls=":", lw=1)
        ax.set_xlabel("pairs stored per input unit, P / N_in")
        ax.set_title(title)
    axes[0].set_ylabel("output bits correct (10% noisy cue)")
    axes[0].legend(fontsize=7)
    save_fig(fig, "e4_dream.png")


if __name__ == "__main__":
    main()
