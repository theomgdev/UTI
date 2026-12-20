"""E5. Does binary processing keep continuous learning stable?

Claim tested (UTI 2025, Sec. 1.3): intermediate values can cause a
"correlation explosion"; binary (0/1) outputs give natural clipping that keeps
the system stable.

Setup. N = 200 units, driven by a stream of 10 input patterns (each held for 5
steps) while learning at every step, the way the paper wants the network to
live. Dynamics: x(t+1) = f(W x(t) / sqrt(N) + u(t)), f = sign (binary) or
tanh (graded). Rules: the paper's kernel (generalised to graded values as
eta * x_j x_i / max(|x_j - x_i|, eps)) and centred temporal Hebb. Weight
control: none, or synaptic scaling (each unit's incoming weight vector is kept
at a fixed norm, in the spirit of Turrigiano's homeostatic scaling).

We track the size of W, whether all units collapse to one shared value
("consensus"), and input selectivity: does the state still tell the inputs apart?
"""
from __future__ import annotations

import numpy as np

from common import PALETTE, plt, save_fig, save_json
from uti import random_patterns, sign

N = 200
T = 4000
ETA = 0.001
EPS = 0.01
SEEDS = 3
LOG_EVERY = 100
ROW_NORM = 1.0  # recurrent field comparable to the input field


def f(h, unit):
    if unit == "binary":
        return sign(h)
    if unit == "graded_steep":
        return np.tanh(4.0 * h)
    return np.tanh(h)


def update(x_prev, x_now, rule):
    if rule == "hebb":
        dw = ETA * np.outer(x_now, x_prev)
    else:
        diff = np.abs(x_now[:, None] - x_prev[None, :])
        dw = ETA * np.outer(x_now, x_prev) / np.maximum(diff, EPS)
    np.fill_diagonal(dw, 0.0)
    return dw


def run(unit, rule, scaling, seed):
    rng = np.random.default_rng(seed)
    pats = random_patterns(10, N, rng)
    w = rng.normal(0, 1 / np.sqrt(N), (N, N))
    np.fill_diagonal(w, 0.0)
    x = f(rng.normal(size=N), unit)
    log = []
    states, labels = [], []
    for t in range(T):
        k = (t // 5) % 10
        u = pats[k]
        x_new = f(w @ x / np.sqrt(N) + u, unit)
        w += update(x, x_new, rule)
        if scaling:
            norms = np.linalg.norm(w, axis=1, keepdims=True) + 1e-12
            w *= ROW_NORM / norms  # every unit keeps the same total incoming strength
        x = x_new
        if not np.all(np.isfinite(w)):
            log.append(dict(t=t, w_norm=float("inf"), consensus=float("nan")))
            break
        if t >= T - 500:
            states.append(x.copy()); labels.append(k)
        if t % LOG_EVERY == 0:
            log.append(dict(t=t, w_norm=float(np.linalg.norm(w)), consensus=float(abs(np.mean(x)))))
    sel = float("nan")
    if states:
        s = np.array(states); lab = np.array(labels)
        sb = np.sign(s)
        m = sb @ pats.T / N  # overlap of state with each input pattern
        own = m[np.arange(len(lab)), lab].mean()
        other = (m.sum(1) - m[np.arange(len(lab)), lab]).mean() / 9
        sel = float(own - other)
    # memory test: input switched off, 20%-corrupted cue, 10 free steps
    mem = []
    if np.all(np.isfinite(w)):
        for k in range(10):
            y = pats[k].copy()
            y[rng.random(N) < 0.2] *= -1
            for _ in range(10):
                y = f(w @ y / np.sqrt(N), unit)
            mem.append(float(np.sign(y) @ pats[k] / N))
    memory = float(np.mean(mem)) if mem else float("nan")
    return log, sel, memory


def main():
    out = []
    for unit in ["binary", "graded", "graded_steep"]:
        for rule in ["kernel", "hebb"]:
            for scaling in [False, True]:
                sels, logs, mems = [], [], []
                for s in range(SEEDS):
                    lg, sel, mem = run(unit, rule, scaling, 300 + s)
                    sels.append(sel); logs.append(lg); mems.append(mem)
                final_norm = [lg[-1]["w_norm"] for lg in logs]
                final_cons = [np.mean([r["consensus"] for r in lg[-5:]]) for lg in logs]
                row = dict(unit=unit, rule=rule, scaling=scaling,
                           selectivity=float(np.nanmean(sels)), selectivity_sd=float(np.nanstd(sels)),
                           memory=float(np.nanmean(mems)), memory_sd=float(np.nanstd(mems)),
                           final_w_norm=float(np.mean(final_norm)), final_consensus=float(np.nanmean(final_cons)),
                           log=logs[0])
                out.append(row)
                print({k: v for k, v in row.items() if k != "log"}, flush=True)
    save_json("e5_binary_stability.json", out)

    fig, axes = plt.subplots(1, 2, figsize=(11, 3.6), gridspec_kw={"width_ratios": [1, 1.6]})
    ax = axes[0]
    for row, c in zip([r for r in out if not r["scaling"] and r["unit"] != "graded_steep"], PALETTE):
        lg = row["log"]
        ax.semilogy([r["t"] for r in lg], [r["w_norm"] for r in lg], color=c,
                    label=f"{row['unit']}, {row['rule']}")
    ax.set_xlabel("time step"); ax.set_ylabel("|W| (Frobenius)")
    ax.set_title("Without weight control, weights grow anyway")
    ax.legend(fontsize=7)
    ax = axes[1]
    short = {"binary": "binary", "graded": "tanh", "graded_steep": "tanh x4"}
    labels = [f"{short[r['unit']]}\n{r['rule']}\n{'scaled' if r['scaling'] else 'raw'}" for r in out]
    xs = np.arange(len(out))
    ax.bar(xs - 0.2, [r["selectivity"] for r in out], 0.4, yerr=[r["selectivity_sd"] for r in out],
           color=PALETTE[0], capsize=2, label="still hears its input")
    ax.bar(xs + 0.2, [r["memory"] for r in out], 0.4, yerr=[r["memory_sd"] for r in out],
           color=PALETTE[2], capsize=2, label="remembers with input off")
    ax.set_xticks(xs); ax.set_xticklabels(labels, fontsize=6)
    ax.set_title("Only binary units with weight control remember")
    ax.legend(fontsize=7)
    save_fig(fig, "e5_binary_stability.png")


if __name__ == "__main__":
    main()
