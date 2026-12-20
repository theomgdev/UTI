import numpy as np

from uti import TemporalNet, drift_of_kernel, hebb_update, kernel_update, random_patterns


def test_kernel_is_hebb_plus_drift():
    rng = np.random.default_rng(1)
    for eps in [1e-3, 0.01, 0.1, 0.5, 1.0, 2.0]:
        x0, x1 = random_patterns(2, 50, rng)
        a, d = drift_of_kernel(0.3, eps)
        k = kernel_update(x0, x1, 0.3, eps)
        h = hebb_update(x0, x1, 1.0)
        expect = a * h + d
        np.fill_diagonal(expect, 0.0)
        assert np.allclose(k, expect)


def test_eps_two_removes_drift():
    a, d = drift_of_kernel(1.0, 2.0)
    assert abs(d) < 1e-12 and a > 0


def test_hebb_recalls_short_loop():
    rng = np.random.default_rng(2)
    net = TemporalNet(200, rng)
    seq = random_patterns(5, 200, rng)
    net.store_cycle(seq)
    assert net.recall_cycle(seq, noise=0.1) > 0.95


def test_closed_form_matches_online_store():
    import os
    import sys
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "experiments"))
    from e1_kernel_drift import build

    rng = np.random.default_rng(3)
    seq = random_patterns(7, 40, rng)
    for rule, eps in [("hebb", None), ("kernel", 0.1), ("kernel", 1.0)]:
        net = TemporalNet(40, rng)
        kw = {"rule": rule, "eta": 1.0}
        if eps is not None:
            kw["eps"] = eps
        net.store_cycle(seq, **kw)
        assert np.allclose(net.W, build(seq, rule, eps))
