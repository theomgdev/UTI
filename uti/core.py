"""Core of the UTI reference model.

Units are bipolar (+1 / -1). A {0,1} unit a maps to x = 2a - 1, so nothing is
lost by working in the bipolar picture, and the algebra is much cleaner.

The network is a synchronous recurrent network:

    x(t+1) = sign(W x(t))

W[j, i] is the weight from unit i (the presynaptic unit, active at t-1) to
unit j (the postsynaptic unit, active at t). There are no self-connections.
"""
from __future__ import annotations

import numpy as np


def sign(h: np.ndarray) -> np.ndarray:
    """Sign with ties broken towards +1, so every state stays bipolar."""
    return np.where(h >= 0, 1.0, -1.0)


def random_patterns(p: int, n: int, rng: np.random.Generator) -> np.ndarray:
    """p unbiased random bipolar patterns of length n, shape (p, n)."""
    return rng.choice([-1.0, 1.0], size=(p, n))


def overlap(a: np.ndarray, b: np.ndarray) -> float:
    """Normalised overlap m = a.b / n, in [-1, 1]."""
    return float(a @ b) / a.shape[-1]


# --------------------------------------------------------------------------
# Learning rules
# --------------------------------------------------------------------------

def kernel_update(x_prev: np.ndarray, x_now: np.ndarray, eta: float, eps: float) -> np.ndarray:
    """The rule of the 2025 UTI paper, taken literally.

        dW[j, i] = eta * s * 1 / max(|x_j(t) - x_i(t-1)|, eps)

    with the sign s = x_j(t) * x_i(t-1): agreement strengthens, disagreement
    pushes the weight negative ("positive reinforcement" and "negative
    discrimination" in the paper's words).

    For bipolar units |x_j - x_i| is 0 (agree) or 2 (disagree), so the update
    is +eta/eps on agreement and -eta/2 on disagreement.
    """
    diff = np.abs(x_now[:, None] - x_prev[None, :])
    s = x_now[:, None] * x_prev[None, :]
    dw = eta * s / np.maximum(diff, eps)
    np.fill_diagonal(dw, 0.0)
    return dw


def hebb_update(x_prev: np.ndarray, x_now: np.ndarray, eta: float) -> np.ndarray:
    """Centred temporal Hebbian rule dW[j, i] = eta * x_j(t) * x_i(t-1)."""
    dw = eta * np.outer(x_now, x_prev)
    np.fill_diagonal(dw, 0.0)
    return dw


def drift_of_kernel(eta: float, eps: float) -> tuple[float, float]:
    """Exact decomposition of the kernel rule for bipolar units.

    kernel_update == A * x_j x_i + D, element-wise, with

        A = eta * (1/eps + 1/2) / 2   (a Hebbian gain)
        D = eta * (1/eps - 1/2) / 2   (a constant drift added to every weight)

    Returns (A, D).
    """
    a = eta * (1.0 / eps + 0.5) / 2.0
    d = eta * (1.0 / eps - 0.5) / 2.0
    return a, d


# --------------------------------------------------------------------------
# Network
# --------------------------------------------------------------------------

class TemporalNet:
    """A recurrent network of bipolar units with temporal (t-1 -> t) plasticity."""

    def __init__(self, n: int, rng: np.random.Generator | None = None):
        self.n = n
        self.W = np.zeros((n, n))
        self.rng = rng if rng is not None else np.random.default_rng(0)

    # ---- dynamics -------------------------------------------------------
    def step(self, x: np.ndarray) -> np.ndarray:
        return sign(self.W @ x)

    def run(self, x0: np.ndarray, steps: int) -> np.ndarray:
        """Free-run the network; returns the trajectory, shape (steps+1, n)."""
        traj = np.empty((steps + 1, self.n))
        traj[0] = x0
        x = x0
        for t in range(steps):
            x = self.step(x)
            traj[t + 1] = x
        return traj

    # ---- learning -------------------------------------------------------
    def learn_transition(self, x_prev, x_now, rule: str = "hebb", eta: float = 1.0,
                         eps: float = 1e-2, decay: float = 0.0) -> None:
        if decay:
            self.W *= (1.0 - decay)
        if rule == "hebb":
            self.W += hebb_update(x_prev, x_now, eta)
        elif rule == "kernel":
            self.W += kernel_update(x_prev, x_now, eta, eps)
        else:
            raise ValueError(f"unknown rule {rule!r}")

    def store_cycle(self, seq: np.ndarray, passes: int = 1, **kw) -> None:
        """Teacher-force ("dream") a closed loop seq[0] -> seq[1] -> ... -> seq[0]."""
        p = len(seq)
        for _ in range(passes):
            for k in range(p):
                self.learn_transition(seq[k], seq[(k + 1) % p], **kw)

    def store_fixed_points(self, pats: np.ndarray, **kw) -> None:
        """A fixed point is a loop of length one: x -> x."""
        for x in pats:
            self.learn_transition(x, x, **kw)

    # ---- measurement ----------------------------------------------------
    def recall_cycle(self, seq: np.ndarray, noise: float = 0.1, steps: int | None = None) -> float:
        """Start from a noisy seq[0], free-run, return the mean overlap with the
        expected element of the loop over the last len(seq) steps."""
        p = len(seq)
        steps = steps if steps is not None else 2 * p + 5
        x0 = seq[0].copy()
        flip = self.rng.random(self.n) < noise
        x0[flip] *= -1
        traj = self.run(x0, steps)
        ms = []
        for t in range(steps - p + 1, steps + 1):
            ms.append(overlap(traj[t], seq[t % p]))
        return float(np.mean(ms))

    def recall_fixed(self, x: np.ndarray, noise: float = 0.1, steps: int = 20) -> float:
        x0 = x.copy()
        flip = self.rng.random(self.n) < noise
        x0[flip] *= -1
        traj = self.run(x0, steps)
        return overlap(traj[-1], x)

    def settle(self, x0: np.ndarray, steps: int = 30) -> np.ndarray:
        return self.run(x0, steps)[-1]
