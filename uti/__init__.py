"""Minimal, dependency-light reference implementation of the UTI learning rules.

Everything here runs on a CPU with NumPy. The goal is clarity, not speed.
"""
from .core import (
    random_patterns,
    sign,
    overlap,
    kernel_update,
    hebb_update,
    drift_of_kernel,
    TemporalNet,
)

__all__ = [
    "random_patterns",
    "sign",
    "overlap",
    "kernel_update",
    "hebb_update",
    "drift_of_kernel",
    "TemporalNet",
]
__version__ = "1.0.0"
