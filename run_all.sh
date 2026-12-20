#!/usr/bin/env bash
# Re-run every experiment from scratch on a CPU. About 3 minutes on 4 cores.
set -euo pipefail
cd "$(dirname "$0")/experiments"
for e in e1_kernel_drift e2_loops e3_primacy e4_dream e5_binary_stability e6_growth e7_safety; do
  echo "== $e"
  python3 "$e.py" > /dev/null
done
echo "Results in results/, figures in figures/."
